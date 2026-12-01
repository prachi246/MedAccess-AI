"""Tests for the accessibility scoring module."""
from app.services import scoring
from app.services.scoring import (
    CLASSIFICATION_HIGH,
    CLASSIFICATION_LOW,
    CLASSIFICATION_MODERATE,
    FeatureAssessment,
    INSUFFICIENT_EVIDENCE,
    calculate_overall_score,
    classify,
)


def _feature(name, status, applicable, score):
    return FeatureAssessment(name=name, status=status, applicable=applicable, score=score)


def test_normal_weighted_score():
    features = [
        _feature("Easy-Open Cap Detection", "Detected", True, 80),
        _feature("Grip Detection", "Detected", True, 60),
        _feature("Opening Tab Detection", "Not Applicable", False, None),
        _feature("Packaging Shape Analysis", "Detected", True, 70),
        _feature("One-Handed Use Assessment", "Likely Suitable", True, 90),
    ]
    # weighted: (80*25 + 60*20 + 70*20 + 90*15) / (25+20+20+15) = (2000+1200+1400+1350)/80 = 5950/80 = 74.375 -> 74
    result = calculate_overall_score(features)
    assert result["score"] == 74
    assert result["classification"] == CLASSIFICATION_MODERATE


def test_exclude_non_applicable_features():
    features = [
        _feature("Easy-Open Cap Detection", "Not Applicable", False, None),
        _feature("Grip Detection", "Detected", True, 60),
        _feature("Opening Tab Detection", "Detected", True, 80),
        _feature("Packaging Shape Analysis", "Detected", True, 70),
        _feature("One-Handed Use Assessment", "Likely Suitable", True, 90),
    ]
    # cap excluded: (60*20 + 80*20 + 70*20 + 90*15) / 75 = (1200+1600+1400+1350)/75 = 5550/75 = 74
    result = calculate_overall_score(features)
    assert result["score"] == 74
    assert "Easy-Open Cap Detection" not in result["included_features"]


def test_exclude_insufficient_evidence():
    features = [
        _feature("Easy-Open Cap Detection", "Cannot Determine", True, None),
        _feature("Grip Detection", "Detected", True, 60),
        _feature("Opening Tab Detection", "Cannot Determine", True, None),
        _feature("Packaging Shape Analysis", "Detected", True, 70),
        _feature("One-Handed Use Assessment", "Likely Suitable", True, 90),
    ]
    # only grip, shape, one-handed: (60*20 + 70*20 + 90*15) / 55 = (1200+1400+1350)/55 = 3950/55 = 71.81 -> 72
    result = calculate_overall_score(features)
    assert result["score"] == 72
    assert "Easy-Open Cap Detection" not in result["included_features"]


def test_score_rounding():
    features = [
        _feature("Easy-Open Cap Detection", "Detected", True, 80),
        _feature("Grip Detection", "Detected", True, 60),
        _feature("Opening Tab Detection", "Not Applicable", False, None),
        _feature("Packaging Shape Analysis", "Not Applicable", False, None),
        _feature("One-Handed Use Assessment", "Likely Suitable", True, 90),
    ]
    # (80*25 + 60*20 + 90*15) / 60 = (2000+1200+1350)/60 = 4550/60 = 75.833 -> 76
    result = calculate_overall_score(features)
    assert result["score"] == 76


def test_no_assessable_features():
    features = [
        _feature("Easy-Open Cap Detection", "Not Applicable", False, None),
        _feature("Grip Detection", "Cannot Determine", True, None),
        _feature("Opening Tab Detection", "Not Applicable", False, None),
        _feature("Packaging Shape Analysis", "Cannot Determine", True, None),
        _feature("One-Handed Use Assessment", "Cannot Determine", True, None),
    ]
    result = calculate_overall_score(features)
    assert result["score"] is None
    assert result["classification"] == INSUFFICIENT_EVIDENCE


def test_classification_boundaries():
    assert classify(80) == CLASSIFICATION_HIGH
    assert classify(100) == CLASSIFICATION_HIGH
    assert classify(79) == CLASSIFICATION_MODERATE
    assert classify(50) == CLASSIFICATION_MODERATE
    assert classify(49) == CLASSIFICATION_LOW
    assert classify(0) == CLASSIFICATION_LOW


def test_full_score_high_accessibility():
    features = [
        _feature("Easy-Open Cap Detection", "Detected", True, 95),
        _feature("Grip Detection", "Detected", True, 90),
        _feature("Opening Tab Detection", "Detected", True, 88),
        _feature("Packaging Shape Analysis", "Detected", True, 92),
        _feature("One-Handed Use Assessment", "Likely Suitable", True, 95),
    ]
    result = calculate_overall_score(features)
    assert result["score"] == 92
    assert result["classification"] == CLASSIFICATION_HIGH


def test_feature_from_raw_parses_score():
    raw = {"name": "Grip Detection", "status": "Detected", "applicable": True, "score": "65"}
    f = scoring.feature_from_raw(raw)
    assert f.score == 65.0
    assert f.has_usable_score is True


def test_feature_from_raw_none_score():
    raw = {"name": "Grip Detection", "status": "Cannot Determine", "applicable": True, "score": None}
    f = scoring.feature_from_raw(raw)
    assert f.has_usable_score is False
