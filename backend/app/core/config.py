
"""Application configuration loaded from environment variables."""

from __future__ import annotations

import json
import os
from dataclasses import dataclass, field
from typing import List, Optional

from dotenv import load_dotenv

load_dotenv()


def _split_origins(raw: str) -> List[str]:
    return [
        origin.strip()
        for origin in raw.split(",")
        if origin.strip()
    ]


@dataclass
class Settings:

    # Gemini configuration
    gemini_api_key: str = field(
        default_factory=lambda: os.getenv("GEMINI_API_KEY", "")
    )

    gemini_model: str = field(
        default_factory=lambda: os.getenv(
            "GEMINI_MODEL",
            "gemini-3.8-flash"
        )
    )

    # Vision models tried, in order, when the primary model is overloaded or
    # unavailable. Comma separated. Both defaults were verified to accept
    # images and return the analysis JSON.
    gemini_fallback_models: str = field(
        default_factory=lambda: os.getenv(
            "GEMINI_FALLBACK_MODELS",
            "gemini-3.5-flash-lite,gemini-3.1-flash-lite"
        )
    )

    # Per-request timeout (milliseconds). Bounds a single overloaded attempt so
    # the retry can actually happen.
    gemini_request_timeout_ms: int = field(
        default_factory=lambda: int(os.getenv("GEMINI_REQUEST_TIMEOUT_MS", "60000"))
    )

    # Firebase configuration
    firebase_service_account_path: str = field(
        default_factory=lambda: os.getenv(
            "FIREBASE_SERVICE_ACCOUNT_PATH",
            ""
        )
    )

    firebase_service_account_json: str = field(
        default_factory=lambda: os.getenv(
            "FIREBASE_SERVICE_ACCOUNT_JSON",
            ""
        )
    )

    # Explicit Firebase project ID for the Admin SDK. The Auth service needs it
    # to build its client; the service account's own "project_id" takes
    # precedence when present.
    firebase_project_id: str = field(
        default_factory=lambda: os.getenv(
            "FIREBASE_PROJECT_ID",
            "medaccess-64df4"
        )
    )

    # Server configuration
    host: str = field(
        default_factory=lambda: os.getenv("HOST", "127.0.0.1")
    )

    port: int = field(
        default_factory=lambda: int(os.getenv("PORT", "8000"))
    )

    # Frontend CORS configuration
    cors_origins: List[str] = field(
        default_factory=lambda: _split_origins(
            os.getenv(
                "CORS_ORIGINS",
                "http://localhost:5173,http://127.0.0.1:5173"
            )
        )
    )

    def firebase_credentials(self) -> Optional[dict]:
        """Return Firebase credentials as a dict, or None when not configured."""

        if self.firebase_service_account_json:
            try:
                return json.loads(
                    self.firebase_service_account_json
                )
            except json.JSONDecodeError as exc:
                raise ValueError(
                    "FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON."
                ) from exc

        path = self.firebase_service_account_path

        if path and os.path.isfile(path):
            with open(path, "r", encoding="utf-8") as handle:
                return json.load(handle)

        return None

    @property
    def gemini_configured(self) -> bool:
        return bool(self.gemini_api_key)

    @property
    def firebase_configured(self) -> bool:
        return self.firebase_credentials() is not None


settings = Settings()
