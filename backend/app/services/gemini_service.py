"""
Gemini Vision integration.

Sends the uploaded image to a configurable Gemini multimodal model and parses
the structured accessibility assessment for all six features.

Robust against:
  * Missing API key (raises a configuration error instead of faking results).
  * Transient upstream failures (429 / 503 / other 5xx): retried with
    exponential backoff, then the request fails over to a secondary model.
  * A model that is gone or not enabled for this key: skipped for the next one.
  * Malformed JSON (falls back to text extraction + best-effort parse).
  * Incomplete feature lists (missing features are filled with Cannot Determine).

Every model in the chain is called with the identical system prompt, image part
and JSON response configuration, so all of them return the same structure.
"""
from __future__ import annotations

import json
import re
import time
from typing import Any, List, Optional

from google import genai
from google.genai import errors as genai_errors
from google.genai import types

from app.core.config import settings
from app.services.image_service import ValidatedImage
from app.services.scoring import FeatureAssessment, feature_from_raw

# Upstream conditions that are worth retrying on the same model.
_RETRYABLE_CODES = frozenset({429, 500, 502, 503, 504})
_RETRYABLE_STATUSES = frozenset({
    "RESOURCE_EXHAUSTED",
    "UNAVAILABLE",
    "OVERLOADED",
    "INTERNAL",
    "DEADLINE_EXCEEDED",
})

# The model itself cannot serve this request (retired, not enabled for the
# key) - retrying it is pointless, so move on to the next model.
_MODEL_UNAVAILABLE_CODES = frozenset({404, 403})
_MODEL_UNAVAILABLE_STATUSES = frozenset({"NOT_FOUND", "PERMISSION_DENIED"})

_MAX_ATTEMPTS_PER_MODEL = 2
_INITIAL_BACKOFF_SECONDS = 2.0
_BACKOFF_MULTIPLIER = 2.0


EXPECTED_FEATURE_NAMES = [
    "Easy-Open Cap Detection",
    "Grip Detection",
    "Opening Tab Detection",
    "Packaging Shape Analysis",
    "One-Handed Use Assessment",
]

SYSTEM_PROMPT = (
    "You are an accessibility expert analyzing medicine packaging photographs for "
    "physical accessibility, especially for elderly people, people with disabilities, "
    "and people with limited hand mobility.\n\n"
    "You will be shown a photograph of medicine packaging. Analyze exactly these five "
    "visual features:\n"
    "1. Easy-Open Cap Detection\n"
    "2. Grip Detection\n"
    "3. Opening Tab Detection\n"
    "4. Packaging Shape Analysis\n"
    "5. One-Handed Use Assessment\n\n"
    "Do NOT add Braille, tactile marking, or any other features.\n\n"
    "Rules:\n"
    "- Only report what you can actually see. Never fabricate observations.\n"
    "- If a feature does not apply to the packaging type (e.g. a bottle cap on a "
    "blister pack), set applicable=false and status='Not Applicable'.\n"
    "- If there is not enough visual evidence to judge a feature, set status='Cannot "
    "Determine' and do not provide a numeric score.\n"
    "- When assessable, give each feature a score from 0 to 100 (higher = more "
    "accessible) based ONLY on what is visible.\n"
    "- Never claim to measure actual opening force, material strength, or real "
    "physical usability. One-Handed Use is an AI visual estimate, not a physical "
    "test.\n"
    "- For One-Handed Use Assessment use status one of: 'Likely Suitable', "
    "'Potentially Difficult', 'Cannot Determine'.\n"
    "- Confidence must be one of: 'High', 'Medium', 'Low'.\n"
    "- Do NOT return an overall score. The backend computes that.\n\n"
    "Return ONLY valid JSON (no markdown fences) with exactly this shape:\n"
    "{\n"
    '  "packaging_type": string,\n'
    '  "summary": string,\n'
    '  "features": [\n'
    '    {\n'
    '      "name": "Easy-Open Cap Detection",\n'
    '      "status": "Detected" | "Not Detected" | "Not Applicable" | "Cannot Determine" | "Likely Suitable" | "Potentially Difficult",\n'
    '      "applicable": boolean,\n'
    '      "score": number | null,\n'
    '      "confidence": "High" | "Medium" | "Low",\n'
    '      "observation": string,\n'
    '      "reasoning": string,\n'
    '      "recommendation": string\n'
    "    }\n"
    "  ],\n"
    '  "positive_features": [string],\n'
    '  "accessibility_challenges": [string],\n'
    '  "recommendations": [string]\n'
    "}\n"
    "The features array must contain exactly 5 entries, one per feature listed above, "
    "in that order."
)


class GeminiConfigurationError(RuntimeError):
    """Raised when Gemini is not properly configured."""


class GeminiAnalysisError(RuntimeError):
    """Raised when Gemini returns a response that cannot be used."""


def _ensure_configured() -> None:
    if not settings.gemini_configured:
        raise GeminiConfigurationError(
            "Gemini API key is not configured. Set GEMINI_API_KEY in the backend .env file."
        )


def _extract_json(text: str) -> Any:
    """Extract JSON from a model response, tolerant of code fences or extra prose."""
    text = text.strip()
    # Strip markdown code fences if present.
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    # Try direct parse first.
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    # Fallback: find the first {...} block.
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        try:
            return json.loads(match.group(0))
        except json.JSONDecodeError:
            pass
    raise GeminiAnalysisError("Gemini response was not valid JSON.")


def _normalize_features(raw_features: List[dict]) -> List[FeatureAssessment]:
    """Ensure exactly the expected features, in order, filling gaps."""
    by_name: dict[str, FeatureAssessment] = {}
    for raw in raw_features or []:
        feature = feature_from_raw(raw)
        if feature.name:
            by_name[feature.name] = feature

    result: List[FeatureAssessment] = []
    for expected in EXPECTED_FEATURE_NAMES:
        if expected in by_name:
            result.append(by_name[expected])
        else:
            # Best-effort fuzzy match.
            match = next(
                (by_name[k] for k in by_name if expected.lower() in k.lower() or k.lower() in expected.lower()),
                None,
            )
            if match:
                result.append(match)
            else:
                result.append(
                    FeatureAssessment(
                        name=expected,
                        status="Cannot Determine",
                        applicable=False,
                        confidence="Low",
                        observation="Gemini did not return this feature.",
                        reasoning="The feature was missing from the AI response.",
                        recommendation="Try uploading a clearer photo.",
                    )
                )
    return result


def _model_chain() -> List[str]:
    """Primary model first, then the configured fallbacks (de-duplicated)."""
    candidates = [settings.gemini_model]
    candidates.extend(settings.gemini_fallback_models.split(","))

    chain: List[str] = []
    for candidate in candidates:
        name = candidate.strip()
        if name and name not in chain:
            chain.append(name)
    return chain


def _is_retryable(exc: Exception) -> bool:
    """True for transient upstream failures (rate limits, overload, 5xx)."""
    if not isinstance(exc, genai_errors.APIError):
        return False
    if exc.code in _RETRYABLE_CODES:
        return True
    return (exc.status or "").upper() in _RETRYABLE_STATUSES


def _is_model_unavailable(exc: Exception) -> bool:
    """True when this specific model cannot serve the request at all."""
    if not isinstance(exc, genai_errors.APIError):
        return False
    if exc.code in _MODEL_UNAVAILABLE_CODES:
        return True
    return (exc.status or "").upper() in _MODEL_UNAVAILABLE_STATUSES


def _generate_with_failover(
    client: genai.Client,
    image_part: types.Part,
    user_prompt: str,
) -> Any:
    """
    Call Gemini, retrying transient failures and failing over between models.

    The system prompt, image part and JSON response config are identical for
    every model, so a fallback returns exactly the same response structure.
    """
    chain = _model_chain()
    last_error: Optional[Exception] = None

    for model in chain:
        delay = _INITIAL_BACKOFF_SECONDS
        for attempt in range(1, _MAX_ATTEMPTS_PER_MODEL + 1):
            try:
                return client.models.generate_content(
                    model=model,
                    contents=[image_part, user_prompt],
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_PROMPT,
                        temperature=0.2,
                        response_mime_type="application/json",
                    ),
                )
            except Exception as exc:
                last_error = exc

                if _is_retryable(exc):
                    # Retry the same model with exponential backoff; if the
                    # attempts are used up, the loop moves to the next model.
                    if attempt < _MAX_ATTEMPTS_PER_MODEL:
                        time.sleep(delay)
                        delay *= _BACKOFF_MULTIPLIER
                    continue

                if _is_model_unavailable(exc):
                    # No point retrying this model - try the next one.
                    break

                # Permanent error (bad image, malformed request, ...). Retrying
                # and falling back would only waste time.
                raise GeminiAnalysisError(f"Gemini request failed: {exc}") from exc

    raise GeminiAnalysisError(
        "The AI analysis service is temporarily unavailable - the vision models "
        "are overloaded or rate limited right now. This is usually temporary, so "
        f"please wait a moment and try again. (Models tried: {', '.join(chain)})"
    ) from last_error


def analyze_packaging(image: ValidatedImage, packaging_type: str) -> dict:
    """
    Run Gemini Vision analysis on a validated image.

    Returns a dict ready for scoring + persistence:
      {
        "packaging_type": str,
        "summary": str,
        "features": List[FeatureAssessment],
        "positive_features": List[str],
        "accessibility_challenges": List[str],
        "recommendations": List[str]
      }
    """
    _ensure_configured()

    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(
            timeout=settings.gemini_request_timeout_ms
        ),
    )

    user_prompt = (
        f"Packaging type selected by user: {packaging_type}.\n"
        "Analyze this medicine packaging photograph and return the JSON described "
        "in the system instructions."
    )

    image_part = types.Part.from_bytes(
        data=image.raw_bytes,
        mime_type=image.mime_type,
    )

    response = _generate_with_failover(client, image_part, user_prompt)

    text = getattr(response, "text", "") or ""
    if not text:
        # Some responses expose candidates instead of a top-level text field.
        try:
            candidates = response.candidates
            if candidates:
                text = candidates[0].content.parts[0].text or ""
        except Exception:
            text = ""

    if not text:
        raise GeminiAnalysisError("Gemini returned an empty response.")

    data = _extract_json(text)
    if not isinstance(data, dict):
        raise GeminiAnalysisError("Gemini response was not a JSON object.")

    raw_features = data.get("features", [])
    if not isinstance(raw_features, list):
        raw_features = []

    features = _normalize_features(raw_features)

    def _str_list(key: str) -> List[str]:
        value = data.get(key, [])
        if not isinstance(value, list):
            return []
        return [str(item).strip() for item in value if str(item).strip()]

    return {
        "packaging_type": str(data.get("packaging_type", packaging_type)).strip() or packaging_type,
        "summary": str(data.get("summary", "")).strip(),
        "features": features,
        "positive_features": _str_list("positive_features"),
        "accessibility_challenges": _str_list("accessibility_challenges"),
        "recommendations": _str_list("recommendations"),
    }
