"""Deterministic SRS grading rules shared by result and export workflows."""

from collections.abc import Mapping, Sequence
from decimal import ROUND_HALF_UP, Decimal

CATEGORIES = ("participation", "behavior", "absence", "notebook")


def round2(value: float) -> float:
    return float(Decimal(str(value)).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def normalize_activity(
    raw: Mapping[str, float], maxima: Mapping[str, float]
) -> dict[str, float]:
    """Return the four normalized scores. A zero maximum is explicitly zero."""
    result: dict[str, float] = {}
    for category in CATEGORIES:
        score = float(raw[category])
        maximum = float(maxima[category])
        if maximum <= 0:
            value = 0.0
        elif category == "participation":
            value = max(0.0, min(5.0, 5.0 * score / maximum))
        else:
            value = max(5.0 - 5.0 * score / maximum, 0.0)
        result[category] = round2(value)
    result["total"] = round2(sum(result.values()))
    return result


def exam_total(official: float | None, integrated: float | None) -> float | None:
    if official is None or integrated is None:
        return None
    if not 0 <= official <= 20 or not 0 <= integrated <= 20:
        raise ValueError("Marks must be between 0 and 20.")
    return round2((official + integrated) / 2)


def semester_gpa(
    iat: float | None, exam_totals: Sequence[float | None]
) -> float | None:
    """Missing IAT or any exam mark means pending, never an implicit zero."""
    if iat is None or not exam_totals or any(value is None for value in exam_totals):
        return None
    n = len(exam_totals)
    return round2(
        (2 * iat + sum(value for value in exam_totals if value is not None)) / (n + 1)
    )
