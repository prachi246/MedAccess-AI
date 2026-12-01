"""
PDF report generation using ReportLab.

Produces a professional multi-page accessibility report from a saved analysis
record. Handles long text, images, page numbers, and non-applicable features.
"""
from __future__ import annotations

import io
from typing import List, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import (
    BaseDocTemplate,
    Frame,
    Image as RLImage,
    PageBreak,
    PageTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.platypus.flowables import HRFlowable

from app.services.scoring import (
    CLASSIFICATION_HIGH,
    CLASSIFICATION_MODERATE,
    CLASSIFICATION_LOW,
    INSUFFICIENT_EVIDENCE,
    FeatureAssessment,
)

NAVY = colors.HexColor("#1e3a5f")
TEAL = colors.HexColor("#0d9488")
SOFT_BLUE = colors.HexColor("#3b82f6")
LIGHT_GREY = colors.HexColor("#f3f4f6")
MID_GREY = colors.HexColor("#6b7280")
DARK_GREY = colors.HexColor("#374151")
GREEN = colors.HexColor("#16a34a")
AMBER = colors.HexColor("#d97706")
RED = colors.HexColor("#dc2626")


def _classification_color(classification: str) -> colors.Color:
    if classification == CLASSIFICATION_HIGH:
        return GREEN
    if classification == CLASSIFICATION_MODERATE:
        return AMBER
    if classification in (CLASSIFICATION_LOW, INSUFFICIENT_EVIDENCE):
        return RED
    return MID_GREY


def _styles():
    base = getSampleStyleSheet()
    styles = {
        "title": ParagraphStyle(
            "Title", parent=base["Title"], fontSize=24, textColor=NAVY, spaceAfter=4
        ),
        "tagline": ParagraphStyle(
            "Tagline", parent=base["Normal"], fontSize=12, textColor=TEAL, spaceAfter=10
        ),
        "h1": ParagraphStyle("H1", parent=base["Heading1"], fontSize=16, textColor=NAVY, spaceBefore=12, spaceAfter=6),
        "h2": ParagraphStyle("H2", parent=base["Heading2"], fontSize=13, textColor=NAVY, spaceBefore=8, spaceAfter=4),
        "body": ParagraphStyle("Body", parent=base["Normal"], fontSize=10, textColor=DARK_GREY, leading=14),
        "small": ParagraphStyle("Small", parent=base["Normal"], fontSize=8, textColor=MID_GREY, leading=10),
        "label": ParagraphStyle("Label", parent=base["Normal"], fontSize=9, textColor=NAVY, spaceAfter=2),
        "value": ParagraphStyle("Value", parent=base["Normal"], fontSize=10, textColor=DARK_GREY, leading=13),
        "disclaimer": ParagraphStyle("Disclaimer", parent=base["Normal"], fontSize=9, textColor=MID_GREY, leading=12, spaceBefore=8),
        "score": ParagraphStyle("Score", parent=base["Title"], fontSize=28, textColor=NAVY, alignment=1, spaceAfter=0),
        "cell": ParagraphStyle("Cell", parent=base["Normal"], fontSize=9, textColor=DARK_GREY, leading=12),
        "cell_bold": ParagraphStyle("CellBold", parent=base["Normal"], fontSize=9, textColor=NAVY, leading=12, fontName="Helvetica-Bold"),
    }
    return styles


def _on_page(canvas, doc):
    canvas.saveState()
    width, height = A4
    canvas.setStrokeColor(NAVY)
    canvas.setLineWidth(0.5)
    canvas.line(2 * cm, 2 * cm, width - 2 * cm, 2 * cm)
    canvas.setFont("Helvetica", 8)
    canvas.setFillColor(MID_GREY)
    canvas.drawString(2 * cm, 1.5 * cm, "MedAccess - Making Medicine Packaging More Accessible")
    canvas.drawRightString(width - 2 * cm, 1.5 * cm, f"Page {doc.page}")
    canvas.restoreState()


def _feature_table(feature: FeatureAssessment, styles) -> Table:
    score_text = (
        f"{int(feature.score)}/100" if feature.has_usable_score else "N/A"
    )
    data = [
        [Paragraph(f"<b>{feature.name}</b>", styles["cell_bold"]), Paragraph(f"<b>Score:</b> {score_text}", styles["cell"])],
        [Paragraph("<b>Status</b>", styles["cell_bold"]), Paragraph(feature.status or "-", styles["cell"])],
        [Paragraph("<b>Confidence</b>", styles["cell_bold"]), Paragraph(feature.confidence or "-", styles["cell"])],
        [Paragraph("<b>Observation</b>", styles["cell_bold"]), Paragraph(feature.observation or "-", styles["cell"])],
        [Paragraph("<b>Reasoning</b>", styles["cell_bold"]), Paragraph(feature.reasoning or "-", styles["cell"])],
        [Paragraph("<b>Recommendation</b>", styles["cell_bold"]), Paragraph(feature.recommendation or "-", styles["cell"])],
    ]
    table = Table(data, colWidths=[4 * cm, 12 * cm])
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (0, -1), LIGHT_GREY),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("BOX", (0, 0), (-1, -1), 0.5, colors.HexColor("#d1d5db")),
                ("INNERGRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#e5e7eb")),
                ("LEFTPADDING", (0, 0), (-1, -1), 6),
                ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return table


def _bullet_list(items: List[str], styles) -> list:
    flowables = []
    for item in items:
        flowables.append(Paragraph(f"&bull; {item}", styles["body"]))
    if not items:
        flowables.append(Paragraph("None identified.", styles["body"]))
    return flowables


def generate_report_pdf(record: dict, image_bytes: Optional[bytes] = None) -> bytes:
    """
    Generate a PDF report from a saved analysis record.

    Args:
      record: analysis dict with features, score, classification, etc.
      image_bytes: optional raw image bytes for embedding. If absent, the
        stored image URL is used (or skipped if not reachable).
    Returns: PDF bytes.
    """
    styles = _styles()
    buffer = io.BytesIO()

    doc = BaseDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=2 * cm,
        rightMargin=2 * cm,
        topMargin=2 * cm,
        bottomMargin=2.5 * cm,
        title="MedAccess Accessibility Report",
        author="MedAccess",
    )
    frame = Frame(doc.leftMargin, doc.bottomMargin, doc.width, doc.height, id="main")
    doc.addPageTemplates([PageTemplate(id="main", frames=[frame], onPage=_on_page)])

    story: list = []

    # Header
    story.append(Paragraph("MedAccess", styles["title"]))
    story.append(Paragraph("Making Medicine Packaging More Accessible", styles["tagline"]))
    story.append(HRFlowable(width="100%", thickness=1, color=NAVY, spaceAfter=8))

    # Meta table
    date_str = record.get("analysis_date", "")
    meta = [
        [Paragraph("<b>Report date</b>", styles["label"]), Paragraph(date_str, styles["value"])],
        [Paragraph("<b>Packaging type</b>", styles["label"]), Paragraph(record.get("packaging_type", "-"), styles["value"])],
    ]
    meta_table = Table(meta, colWidths=[4 * cm, 12 * cm])
    meta_table.setStyle(TableStyle([("VALIGN", (0, 0), (-1, -1), "TOP"), ("BOTTOMPADDING", (0, 0), (-1, -1), 2)]))
    story.append(meta_table)
    story.append(Spacer(1, 0.4 * cm))

    # Image
    image_url = record.get("image_url")
    if image_bytes:
        try:
            img = RLImage(io.BytesIO(image_bytes), width=8 * cm, height=6 * cm, kind="proportional")
            story.append(img)
            story.append(Spacer(1, 0.3 * cm))
        except Exception:
            pass
    elif image_url:
        # Try to download; if it fails, just note the URL.
        try:
            import urllib.request

            req = urllib.request.Request(image_url)
            with urllib.request.urlopen(req, timeout=10) as resp:  # noqa: S310 - report image
                img_bytes = resp.read()
            img = RLImage(io.BytesIO(img_bytes), width=8 * cm, height=6 * cm, kind="proportional")
            story.append(img)
            story.append(Spacer(1, 0.3 * cm))
        except Exception:
            story.append(Paragraph(f"Image: {image_url}", styles["small"]))
            story.append(Spacer(1, 0.3 * cm))

    # Overall score
    story.append(Paragraph("Overall Accessibility Score", styles["h1"]))
    score = record.get("overall_score")
    classification = record.get("classification", "-")
    if score is None:
        story.append(Paragraph(INSUFFICIENT_EVIDENCE, styles["score"]))
    else:
        story.append(Paragraph(f"{int(score)} / 100", styles["score"]))
    color = _classification_color(classification)
    story.append(Paragraph(f'<font color="{color.hexval()}">{classification}</font>', ParagraphStyle("cls", parent=styles["body"], fontSize=12, alignment=1, textColor=color)))
    story.append(Spacer(1, 0.4 * cm))

    # Summary
    story.append(Paragraph("AI-Generated Summary", styles["h1"]))
    story.append(Paragraph(record.get("summary", "No summary available.") or "No summary available.", styles["body"]))
    story.append(Spacer(1, 0.4 * cm))

    # Feature assessments
    story.append(Paragraph("Feature Assessments", styles["h1"]))
    features_raw = record.get("features", [])
    # Reconstruct FeatureAssessment objects for has_usable_score logic.
    from app.services.scoring import feature_from_raw

    for raw in features_raw:
        if isinstance(raw, FeatureAssessment):
            feature = raw
        else:
            feature = feature_from_raw(raw)
        story.append(_feature_table(feature, styles))
        story.append(Spacer(1, 0.25 * cm))

    # Lists
    story.append(Paragraph("Positive Accessibility Features", styles["h1"]))
    for f in _bullet_list(record.get("positive_features", []), styles):
        story.append(f)
    story.append(Spacer(1, 0.3 * cm))

    story.append(Paragraph("Accessibility Challenges", styles["h1"]))
    for f in _bullet_list(record.get("accessibility_challenges", []), styles):
        story.append(f)
    story.append(Spacer(1, 0.3 * cm))

    story.append(Paragraph("Improvement Recommendations", styles["h1"]))
    for f in _bullet_list(record.get("recommendations", []), styles):
        story.append(f)
    story.append(Spacer(1, 0.3 * cm))

    # Disclaimer
    story.append(HRFlowable(width="100%", thickness=0.5, color=MID_GREY, spaceBefore=6, spaceAfter=6))
    story.append(Paragraph("AI Visual Estimate Disclaimer", styles["h2"]))
    story.append(
        Paragraph(
            "This report is generated by AI image analysis and reflects only what is visible in the "
            "photograph. It is not a physical usability test and does not measure actual opening force, "
            "material strength, or real-world one-handed usability. Confidence levels are AI estimates. "
            "For critical accessibility decisions, conduct physical testing.",
            styles["disclaimer"],
        )
    )

    doc.build(story)
    return buffer.getvalue()
