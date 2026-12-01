
"""
Firebase Admin SDK integration.

Handles:
  * Firebase ID token verification.
  * Firestore analysis records (create, list, get, delete).
  * User profile management.

Images are stored locally by image_storage_service.py.

The verified uid from the token is the ONLY user id trusted for data access.
"""

from __future__ import annotations

from typing import Any, Dict, List, Optional

import firebase_admin
from firebase_admin import App, credentials, firestore

from app.core.config import settings

_app: Optional[App] = None


class FirebaseConfigurationError(RuntimeError):
    """Raised when Firebase is not configured."""


class AuthError(RuntimeError):
    """Raised when a token cannot be verified."""


def _ensure_app() -> App:
    global _app

    if _app is not None:
        return _app

    if firebase_admin._apps:
        _app = firebase_admin.get_app()
        return _app

    creds_dict = settings.firebase_credentials()

    if creds_dict is None:
        raise FirebaseConfigurationError(
            "Firebase is not configured. Provide a service account via "
            "FIREBASE_SERVICE_ACCOUNT_PATH or FIREBASE_SERVICE_ACCOUNT_JSON."
        )

    # The credential must be passed as the ``credential`` argument and the
    # project ID set explicitly. Passing the credential inside ``options``
    # makes the SDK fall back to Application Default Credentials, which carry
    # no project ID in a local setup; every Auth call then fails with
    # "A project ID is required to access the auth service".
    credential = credentials.Certificate(creds_dict)
    project_id = creds_dict.get("project_id") or settings.firebase_project_id

    options: Dict[str, Any] = {}
    if project_id:
        options["projectId"] = project_id

    _app = firebase_admin.initialize_app(
        credential=credential,
        options=options or None,
    )

    return _app


def is_configured() -> bool:
    return settings.firebase_configured


# ---------- Authentication ----------

def verify_token(id_token: str) -> dict:
    """Verify a Firebase ID token and return decoded claims."""

    app = _ensure_app()

    try:
        from firebase_admin import auth as admin_auth

        return admin_auth.verify_id_token(id_token, app=app)

    except FirebaseConfigurationError:
        raise

    except Exception as exc:
        raise AuthError(
            f"Invalid authentication token: {exc}"
        ) from exc


# ---------- Firestore ----------

def _db():
    app = _ensure_app()
    return firestore.client(app)


def save_analysis(user_id: str, record: dict) -> None:
    """Save an analysis under the authenticated user's records."""

    db = _db()

    (
        db.collection("analyses")
        .document(user_id)
        .collection("records")
        .document(record["analysis_id"])
        .set(record)
    )


def list_analyses(user_id: str) -> List[dict]:
    """Return all analysis records belonging to a user."""

    db = _db()

    docs = (
        db.collection("analyses")
        .document(user_id)
        .collection("records")
        .stream()
    )

    records: List[dict] = []

    for doc in docs:
        data = doc.to_dict()

        if data:
            data["analysis_id"] = doc.id
            records.append(data)

    records.sort(
        key=lambda item: item.get("analysis_timestamp", 0),
        reverse=True
    )

    return records


def get_analysis(user_id: str, analysis_id: str) -> Optional[dict]:
    """Get one analysis belonging to a user."""

    db = _db()

    doc = (
        db.collection("analyses")
        .document(user_id)
        .collection("records")
        .document(analysis_id)
        .get()
    )

    if not doc.exists:
        return None

    data = doc.to_dict()

    if data:
        data["analysis_id"] = analysis_id

    return data


def delete_analysis(user_id: str, analysis_id: str) -> None:
    """Delete one analysis belonging to a user."""

    db = _db()

    (
        db.collection("analyses")
        .document(user_id)
        .collection("records")
        .document(analysis_id)
        .delete()
    )


# ---------- User Profile ----------

def update_user_name(user_id: str, name: str) -> None:
    """Update a user's profile name."""

    db = _db()

    db.collection("users").document(user_id).set(
        {"name": name},
        merge=True
    )


def get_user_profile(user_id: str) -> dict:
    """Retrieve a user's profile."""

    db = _db()

    doc = db.collection("users").document(user_id).get()

    if doc.exists:
        return doc.to_dict() or {}

    return {}
