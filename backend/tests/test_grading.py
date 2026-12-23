import pytest

from app.services.grading import exam_total, normalize_activity, round2, semester_gpa


def test_exam_total_and_range_validation():
    assert exam_total(15, 16) == 15.5
    assert exam_total(None, 16) is None
    with pytest.raises(ValueError):
        exam_total(21, 10)


def test_activity_normalization_and_zero_maximum():
    values = normalize_activity(
        {"participation": 4, "behavior": 2, "absence": 0, "notebook": 5},
        {"participation": 8, "behavior": 4, "absence": 0, "notebook": 10},
    )
    assert values == {
        "participation": 2.5,
        "behavior": 2.5,
        "absence": 0.0,
        "notebook": 2.5,
        "total": 7.5,
    }


def test_gpa_stays_pending_when_any_input_is_missing():
    assert semester_gpa(15, [16, None]) is None
    assert semester_gpa(None, [16]) is None
    assert semester_gpa(15, []) is None


def test_gpa_uses_srs_weighting_and_two_decimal_rounding():
    assert semester_gpa(14, [12, 16]) == 18.67
    assert semester_gpa(13.33, [12.5, 12.5]) == 17.22


def test_rounding_uses_consistent_half_up_policy():
    assert round2(2.675) == 2.68
    assert round2(1.245) == 1.25
