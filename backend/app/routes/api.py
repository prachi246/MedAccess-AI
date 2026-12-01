
"""API routes for MedAccess."""
from __future__ import annotations

import time
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response

from app.core.config import settings
from app.services import (
    firebase_service,
    gemini_service,
    image_service,
    image_storage_service,
    pdf_service,
    scoring,
)
from app.services.image_service import ImageValidationError
from app.services.scoring import FeatureAssessment

router = APIRouter()


# ---------- Auth dependency ----------

def _extract_token(authorization: Optional[str]) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=401,
            detail="Missing or invalid Authorization header."
        )
    return authorization.split(" ", 1)[1].strip()


def get_uid(authorization: Optional[str] = Header(None)) -> str:
    """Verify the Firebase ID token and return the verified uid."""
    token = _extract_token(authorization)

    try:
        claims = firebase_service.verify_token(token)
    except firebase_service.AuthError as exc:
        raise HTTPException(status_code=401, detail=str(exc))
    except firebase_service.FirebaseConfigurationError:
        raise HTTPException(
            status_code=500,
            detail="Firebase is not configured on the server."
        )

    uid = claims.get("uid")

    if not uid:
        raise HTTPException(
            status_code=401,
            detail="Token did not contain a uid."
        )

    return uid


# ---------- Helpers ----------

def _feature_to_dict(feature: FeatureAssessment) -> dict:
    return {
        "name": feature.name,
        "status": feature.status,
        "applicable": feature.applicable,
        "score": feature.score,
        "confidence": feature.confidence,
        "observation": feature.observation,
        "reasoning": feature.reasoning,
        "recommendation": feature.recommendation,
    }


def _not_configured_response(detail: str) -> HTTPException:
    return HTTPException(status_code=500, detail=detail)


# ---------- Health ----------

@router.get("/health")
def health() -> dict:
    return {
        "status": "ok",
        "gemini_configured": settings.gemini_configured,
        "firebase_configured": firebase_service.is_configured(),
    }


# ---------- Analyze ----------

@router.post("/analyze")
async def analyze(
    file: UploadFile = File(...),
    packaging_type: str = Form(...),
    uid: str = Depends(get_uid),
) -> dict:

    if not settings.gemini_configured:
        raise _not_configured_response(
            "Gemini API key is not configured on the server. Set GEMINI_API_KEY in backend/.env."
        )

    if not firebase_service.is_configured():
        raise _not_configured_response(
            "Firebase is not configured on the server. Provide a service account in backend/.env."
        )

    raw_bytes = await file.read()

    try:
        validated = image_service.validate_image_bytes(
            raw_bytes,
            file.filename or ""
        )
    except ImageValidationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    # Preprocess image for Gemini.
    processed_bytes = image_service.preprocess_for_gemini(raw_bytes)

    gemini_image = image_service.ValidatedImage(
        raw_bytes=processed_bytes,
        mime_type="image/jpeg",
        format_name="JPEG",
        width=0,
        height=0,
    )

    try:
        gemini_result = gemini_service.analyze_packaging(
            gemini_image,
            packaging_type
        )
    except gemini_service.GeminiConfigurationError as exc:
        raise HTTPException(status_code=500, detail=str(exc))
    except gemini_service.GeminiAnalysisError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"AI analysis failed: {exc}"
        )

    features: List[FeatureAssessment] = gemini_result["features"]
    overall = scoring.calculate_overall_score(features)

    analysis_id = uuid.uuid4().hex
    timestamp = int(time.time())

    analysis_date = time.strftime(
        "%Y-%m-%d %H:%M:%S",
        time.localtime(timestamp)
    )

    # Save original image locally.
    try:
        image_url = image_storage_service.save_image(
            uid,
            analysis_id,
            validated.raw_bytes,
            validated.mime_type,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to store image: {exc}"
        )

    record = {
        "analysis_id": analysis_id,
        "user_id": uid,
        "packaging_type": gemini_result["packaging_type"] or packaging_type,
        "image_url": image_url,
        "image_mime_type": validated.mime_type,
        "overall_score": overall["score"],
        "classification": overall["classification"],
        "summary": gemini_result["summary"],
        "features": [_feature_to_dict(f) for f in features],
        "positive_features": gemini_result["positive_features"],
        "accessibility_challenges": gemini_result["accessibility_challenges"],
        "recommendations": gemini_result["recommendations"],
        "included_features": overall["included_features"],
        "excluded_features": overall["excluded_features"],
        "analysis_timestamp": timestamp,
        "analysis_date": analysis_date,
    }

    try:
        firebase_service.save_analysis(uid, record)
    except Exception as exc:
        image_storage_service.delete_image(uid, analysis_id)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save analysis: {exc}"
        )

    return record


# ---------- List Analyses ----------

@router.get("/analyses")
def list_analyses(uid: str = Depends(get_uid)) -> dict:

    if not firebase_service.is_configured():
        raise _not_configured_response(
            "Firebase is not configured on the server."
        )

    records = firebase_service.list_analyses(uid)

    return {"analyses": records}


# ---------- Get Single Analysis ----------

@router.get("/analyses/{analysis_id}")
def get_analysis(
    analysis_id: str,
    uid: str = Depends(get_uid)
) -> dict:

    if not firebase_service.is_configured():
        raise _not_configured_response(
            "Firebase is not configured on the server."
        )

    record = firebase_service.get_analysis(uid, analysis_id)

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Analysis not found."
        )

    return record


# ---------- Delete Analysis ----------

@router.delete("/analyses/{analysis_id}")
def delete_analysis(
    analysis_id: str,
    uid: str = Depends(get_uid)
) -> dict:

    if not firebase_service.is_configured():
        raise _not_configured_response(
            "Firebase is not configured on the server."
        )

    record = firebase_service.get_analysis(uid, analysis_id)

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Analysis not found."
        )

    try:
        firebase_service.delete_analysis(uid, analysis_id)
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to delete record: {exc}"
        )

    try:
        image_storage_service.delete_image(uid, analysis_id)
    except Exception:
        pass

    return {
        "deleted": True,
        "analysis_id": analysis_id
    }


# ---------- Retrieve Analysis Image ----------

@router.get("/analyses/{analysis_id}/image")
def get_analysis_image(
    analysis_id: str,
    uid: str = Depends(get_uid)
) -> Response:

    if not firebase_service.is_configured():
        raise _not_configured_response(
            "Firebase is not configured on the server."
        )

    # Verify that this analysis belongs to the authenticated user.
    record = firebase_service.get_analysis(uid, analysis_id)

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Analysis not found."
        )

    image_bytes = image_storage_service.get_image(uid, analysis_id)

    if image_bytes is None:
        raise HTTPException(
            status_code=404,
            detail="Image not found."
        )

    mime_type = record.get("image_mime_type", "image/jpeg")

    return Response(
        content=image_bytes,
        media_type=mime_type
    )


# ---------- PDF ----------

@router.get("/analyses/{analysis_id}/pdf")
def download_pdf(
    analysis_id: str,
    uid: str = Depends(get_uid)
) -> Response:

    if not firebase_service.is_configured():
        raise _not_configured_response(
            "Firebase is not configured on the server."
        )

    record = firebase_service.get_analysis(uid, analysis_id)

    if not record:
        raise HTTPException(
            status_code=404,
            detail="Analysis not found."
        )

    try:
        image_bytes = image_storage_service.get_image(uid, analysis_id)

        pdf_bytes = pdf_service.generate_report_pdf(
            record,
            image_bytes=image_bytes
        )

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"PDF generation failed: {exc}"
        )

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="medaccess-report-{analysis_id}.pdf"'
        },
    )


# ---------- Profile ----------

@router.put("/profile")
def update_profile(
    payload: dict,
    uid: str = Depends(get_uid)
) -> dict:

    if not firebase_service.is_configured():
        raise _not_configured_response(
            "Firebase is not configured on the server."
        )

    name = str(payload.get("name", "")).strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Name is required."
        )

    firebase_service.update_user_name(uid, name)

    return {"updated": True}
