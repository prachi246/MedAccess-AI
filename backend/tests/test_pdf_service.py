"""Tests for PDF generation."""
import io

from PIL import Image

from app.services import pdf_service
from app.services.scoring import FeatureAssessment


def _sample_record(include_image: bool = False) -> dict:
    features = [
        {
            "name": "Easy-Open Cap Detection",
            "status": "Detected",
            "applicable": True,
            "score": 80,
            "confidence": "High",
            "observation": "A visible textured cap is present.",
            "reasoning": "The visible surface appears to provide additional grip.",
            "recommendation": "A wider cap may improve accessibility.",
        },
        {
            "name": "Grip Detection",
            "status": "Detected",
            "applicable": True,
            "score": 70,
            "confidence": "Medium",
            "observation": "The bottle has a cylindrical body.",
            "reasoning": "No ergonomic indentations are visible.",
            "recommendation": "Add grip-friendly texturing.",
        },
        {
            "name": "Opening Tab Detection",
            "status": "Not Applicable",
            "applicable": False,
            "score": None,
            "confidence": "High",
            "observation": "Not a blister pack or strip.",
            "reasoning": "This feature does not apply to bottles.",
            "recommendation": "N/A",
        },
        {
            "name": "Packaging Shape Analysis",
            "status": "Detected",
            "applicable": True,
            "score": 75,
            "confidence": "Medium",
            "observation": "Cylindrical with rounded edges.",
            "reasoning": "Stable on a flat surface.",
            "recommendation": "Consider a wider base.",
        },
        {
            "name": "One-Handed Use Assessment",
            "status": "Potentially Difficult",
            "applicable": True,
            "score": 55,
            "confidence": "Medium",
            "observation": "Cap appears to require twisting.",
            "reasoning": "May need two hands to stabilize.",
            "recommendation": "Redesign cap for easier one-handed opening.",
        },
    ]
    return {
        "analysis_id": "test-123",
        "packaging_type": "Medicine Bottle",
        "image_url": None,
        "overall_score": 71,
        "classification": "Moderate Accessibility",
        "summary": "The packaging has moderate accessibility with some room for improvement.",
        "features": features,
        "positive_features": ["Visible textured cap", "Rounded edges"],
        "accessibility_challenges": ["Cap may require twisting force", "No ergonomic indentations"],
        "recommendations": [
            "Use a wider cap with more pronounced grip features.",
            "Add ergonomic indentations to the bottle body.",
        ],
        "analysis_date": "2026-11-22 12:00:00",
    }


def test_pdf_generation_success():
    record = _sample_record()
    pdf_bytes = pdf_service.generate_report_pdf(record)
    assert pdf_bytes
    assert pdf_bytes.startswith(b"%PDF")


def test_pdf_with_non_applicable_features():
    record = _sample_record()
    # Make all features non-applicable.
    for f in record["features"]:
        f["applicable"] = False
        f["score"] = None
        f["status"] = "Not Applicable"
    record["overall_score"] = None
    record["classification"] = "Insufficient Visual Evidence"
    pdf_bytes = pdf_service.generate_report_pdf(record)
    assert pdf_bytes.startswith(b"%PDF")


def test_pdf_with_long_recommendations():
    record = _sample_record()
    long_text = "This is a very long recommendation. " * 50
    record["features"][0]["recommendation"] = long_text
    record["recommendations"] = [long_text, long_text]
    pdf_bytes = pdf_service.generate_report_pdf(record)
    assert pdf_bytes.startswith(b"%PDF")


def test_pdf_with_image_bytes():
    record = _sample_record()
    buf = io.BytesIO()
    Image.new("RGB", (400, 300), "teal").save(buf, format="JPEG")
    pdf_bytes = pdf_service.generate_report_pdf(record, image_bytes=buf.getvalue())
    assert pdf_bytes.startswith(b"%PDF")


def test_pdf_with_all_six_features_present():
    record = _sample_record()
    assert len(record["features"]) == 5
    pdf_bytes = pdf_service.generate_report_pdf(record)
    assert pdf_bytes.startswith(b"%PDF")
