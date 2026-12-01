"""
Accessibility scoring module.

Keeps the final score calculation independent of the Gemini API so it can be
unit tested in isolation. Gemini returns individual feature assessments; this
module computes the weighted overall score and classification.
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional

# Feature weights (sum to 100). Percent points.
FEATURE_WEIGHTS: dict[str, float] = {
    "Easy-Open Cap Detection": 25.0,
    "Grip Detection": 20.0,
    "Opening Tab Detection": 20.0,
    "Packaging Shape Analysis": 20.0,
    "One-Handed Use Assessment": 15.0,
}

CLASSIFICATION_HIGH = "High Accessibility"
CLASSIFICATION_MODERATE = "Moderate Accessibility"
CLASSIFICATION_LOW = "Low Accessibility"
INSUFFICIENT_EVIDENCE = "Insufficient Visual Evidence"

_STATUS_NOT_APPLICABLE = "Not Applicable"
_STATUS_CANNOT_DETERMINE = "Cannot Determine"


@dataclass
class FeatureAssessment:
    name: str
    status: str
    applicable: bool
    score: Optional[float] = None  # 0-100 when assessable
    confidence: str = ""
    observation: str = ""
    reasoning: str = ""
    recommendation: str = ""

    @property
    def has_usable_score(self) -> bool:
        """True when the feature is applicable AND has a concrete numeric score."""
        return bool(self.applicable) and self.status not in (
            _STATUS_NOT_APPLICABLE,
            _STATUS_CANNOT_DETERMINE,
        ) and isinstance(self.score, (int, float))


def classify(score: float) -> str:
    """Map a numeric score (0-100) to an accessibility classification."""
    if score >= 80:
        return CLASSIFICATION_HIGH
    if score >= 50:
        return CLASSIFICATION_MODERATE
    return CLASSIFICATION_LOW


def calculate_overall_score(features: List[FeatureAssessment]) -> dict:
    """
    Compute the weighted overall score from individual feature assessments.

    Rules:
      * Only applicable features with sufficient visual evidence contribute.
      * Non-applicable / cannot-determine features are excluded; their weights
        are not part of the denominator (re-normalization).
      * Returns a dict with: score (int|None), classification, included_features,
        excluded_features.
      * If no feature can be reliably assessed, score is None and classification
        is INSUFFICIENT_EVIDENCE.
    """
    included: List[str] = []
    excluded: List[str] = []
    weighted_sum = 0.0
    weight_sum = 0.0

    for feature in features:
        weight = FEATURE_WEIGHTS.get(feature.name)
        if weight is None:
            # Unknown feature — ignore rather than crash.
            excluded.append(f"{feature.name} (unknown weight)")
            continue

        if feature.has_usable_score:
            weighted_sum += float(feature.score) * weight
            weight_sum += weight
            included.append(feature.name)
        else:
            excluded.append(
                f"{feature.name} ({feature.status if feature.status else 'not assessable'})"
            )

    if weight_sum == 0:
        return {
            "score": None,
            "classification": INSUFFICIENT_EVIDENCE,
            "included_features": included,
            "excluded_features": excluded,
        }

    raw = weighted_sum / weight_sum
    rounded = int(round(raw))
    return {
        "score": rounded,
        "classification": classify(rounded),
        "included_features": included,
        "excluded_features": excluded,
    }


def feature_from_raw(raw: dict) -> FeatureAssessment:
    """Build a FeatureAssessment from a raw dict (e.g. Gemini JSON)."""
    name = str(raw.get("name", "")).strip()
    status = str(raw.get("status", "")).strip()
    applicable = bool(raw.get("applicable", False))
    score = raw.get("score")
    if score in (None, ""):
        score = None
    else:
        try:
            score = float(score)
        except (TypeError, ValueError):
            score = None
    confidence = str(raw.get("confidence", "")).strip()
    observation = str(raw.get("observation", "")).strip()
    reasoning = str(raw.get("reasoning", "")).strip()
    recommendation = str(raw.get("recommendation", "")).strip()
    return FeatureAssessment(
        name=name,
        status=status,
        applicable=applicable,
        score=score,
        confidence=confidence,
        observation=observation,
        reasoning=reasoning,
        recommendation=recommendation,
    )
