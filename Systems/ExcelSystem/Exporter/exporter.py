"""Massar-compatible NotesCC Excel exporter and validator.

Generates an `.xlsx` file matching Massar's `export_notesCC_*.xlsx` structure:
- Worksheet `NotesCC` (right-to-left) with metadata header rows 1-17
- Hidden worksheet `Data` containing `مبرر` in cell A2
- Student rows starting at row 18 with Massar code, full name (merged D:E),
  birth date (DD-MM-YYYY), exam scores (columns G, I), integrated activities
  score (column K), teacher remarks (column M), and absence markers (H, J, L, N)
- Pre-export validation of required fields and decimal score bounds (0.00 - 20.00)
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import re
from pathlib import Path
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

MASSAR_CODE_PATTERN = re.compile(r"^[A-Z]\d{9}$")
HEADER_FILL = PatternFill(fill_type="solid", start_color="FFD9D9D9", end_color="FFD9D9D9")
WHITE_FILL = PatternFill(fill_type="solid", start_color="FFFFFFFF", end_color="FFFFFFFF")
THIN_SIDE = Side(border_style="thin", color="FF000000")
CELL_BORDER = Border(left=THIN_SIDE, right=THIN_SIDE, top=THIN_SIDE, bottom=THIN_SIDE)
CENTER_ALIGN = Alignment(horizontal="center", vertical="center", wrap_text=True)
RIGHT_ALIGN = Alignment(horizontal="right", vertical="center", wrap_text=True)


def validate_export_payload(payload: dict[str, Any]) -> list[str]:
    """Validates required metadata and student score records before exporting."""
    errors: list[str] = []
    students = payload.get("students")
    if not isinstance(students, list) or len(students) == 0:
        errors.append("Export payload must contain a non-empty 'students' list.")
        return errors

    seen_codes: set[str] = set()
    for idx, student in enumerate(students, start=1):
        code = str(student.get("massarCode") or "").strip().upper()
        if not MASSAR_CODE_PATTERN.match(code):
            errors.append(f"Row {idx}: invalid or missing Massar code '{code}'.")
        elif code in seen_codes:
            errors.append(f"Row {idx}: duplicate Massar code '{code}'.")
        seen_codes.add(code)

        full_name = str(student.get("fullName") or "").strip()
        if not full_name:
            family = str(student.get("familyName") or "").strip()
            first = str(student.get("firstName") or "").strip()
            full_name = f"{family} {first}".strip()
        if not full_name:
            errors.append(f"Row {idx}: missing student name for '{code}'.")

        for score_key in ("exam1", "exam2", "activities"):
            value = student.get(score_key)
            if value is None or value == "":
                continue
            try:
                num = float(value)
            except (TypeError, ValueError):
                errors.append(f"Row {idx}: '{score_key}' value '{value}' is not numeric.")
                continue
            if num < 0.0 or num > 20.0:
                errors.append(f"Row {idx}: '{score_key}' value {num} is out of range [0, 20].")

    return errors


def _format_birth_date(value: Any) -> str:
    if not value:
        return ""
    if isinstance(value, (dt.datetime, dt.date)):
        return value.strftime("%d-%m-%Y")
    text = str(value).strip()
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            return dt.datetime.strptime(text, fmt).strftime("%d-%m-%Y")
        except ValueError:
            continue
    return text


def _build_notes_cc_sheet(wb: Workbook, payload: dict[str, Any]) -> None:
    ws = wb.active
    ws.title = "NotesCC"
    ws.sheet_view.rightToLeft = True

    meta = payload.get("metadata") or {}
    students = payload.get("students") or []

    # Row 1: Massar column markers
    for idx in range(1, 16):
        ws.cell(1, idx, get_column_letter(idx))
    for idx in range(16, 27):
        ws.cell(1, idx, "O")

    # Row 2: Massar technical markers
    for idx in range(1, 27):
        cell = ws.cell(2, idx, "sgs")
        cell.number_format = "@"
    ws.cell(2, 7, 10.00).number_format = "0.00"

    # Row 4: Title
    ws.merge_cells("F4:I4")
    title_cell = ws.cell(4, 6, "نقط المراقبة المستمرة")
    title_cell.font = Font(size=14, bold=True)
    title_cell.alignment = CENTER_ALIGN

    # Row 5: Massar identifiers
    ws.cell(5, 3, str(meta.get("schoolCode") or "")).number_format = "@"
    ws.cell(5, 5, str(meta.get("exportUuid") or "")).number_format = "@"
    ws.cell(5, 7, meta.get("semesterNumber", 1)).number_format = "@"
    ws.cell(5, 9, meta.get("examSession", 0)).number_format = "@"
    subject_code = str(meta.get("subjectCode") or "#0033#")
    ws.cell(5, 11, subject_code).number_format = "@"
    ws.cell(5, 13, meta.get("levelCode", "")).number_format = "@"
    ws.cell(5, 15, str(meta.get("classCode") or "")).number_format = "@"

    # Rows 7, 9, 11, 13: Human-readable metadata
    merges = [
        "D7:F7",
        "I7:K7",
        "L7:N7",
        "O7:S7",
        "D9:F9",
        "I9:K9",
        "L9:N9",
        "O9:S9",
        "D11:F11",
        "L11:N11",
        "O11:S11",
        "D13:F13",
    ]
    for rng in merges:
        ws.merge_cells(rng)

    semester_label = meta.get("semesterLabel")
    if not semester_label:
        sem_num = meta.get("semesterNumber", 1)
        semester_label = "الدورة الأولى" if sem_num == 1 else ("الدورة الثانية" if sem_num == 2 else f"الدورة {sem_num}")

    meta_cells = [
        (7, 3, "أكاديمية :"),
        (7, 4, meta.get("academy", "")),
        (7, 7, "م.الإقليمية : "),
        (7, 9, meta.get("province", "")),
        (7, 12, "مؤسسة"),
        (7, 15, meta.get("school", "")),
        (9, 3, "المستوى  :  "),
        (9, 4, meta.get("level", "")),
        (9, 7, "القسم  :"),
        (9, 9, meta.get("className", "")),
        (9, 12, "الاستاذ"),
        (9, 15, meta.get("professorName", "")),
        (11, 3, "الدورة  :"),
        (11, 4, semester_label),
        (11, 7, "نقط :"),
        (11, 12, "المادة"),
        (11, 15, meta.get("subjectName", "")),
        (13, 3, "السنة الدراسية :"),
        (13, 4, meta.get("schoolYear", "")),
    ]
    for row, col, text in meta_cells:
        c = ws.cell(row, col, text)
        c.font = Font(bold=(col in (3, 7, 12)))
        c.alignment = RIGHT_ALIGN

    # Row 15: Massar assessment tags
    for col, tag in ((7, "#1#"), (9, "#2#"), (11, "#4#"), (13, "#100#")):
        ws.merge_cells(start_row=15, start_column=col, end_row=15, end_column=col + 1)
        c = ws.cell(15, col, tag)
        c.alignment = CENTER_ALIGN
        c.number_format = "@"

    # Rows 16-17: Column headers
    ws.merge_cells("B16:B17")
    ws.merge_cells("C16:C17")
    ws.merge_cells("D16:E17")
    ws.merge_cells("F16:F17")

    fixed_headers = [
        (16, 2, "ID", None),
        (16, 3, "رقم  التلميذ  ", HEADER_FILL),
        (16, 4, "إسم التلميذ  ", HEADER_FILL),
        (16, 6, " تاريخ الإزدياد", HEADER_FILL),
    ]
    for row, col, label, fill in fixed_headers:
        cell = ws.cell(row, col, label)
        cell.font = Font(bold=True)
        cell.alignment = CENTER_ALIGN
        cell.border = CELL_BORDER
        if fill:
            cell.fill = fill

    group_headers = [
        (7, "الفرض الأول", "النقطة", "التغيب"),
        (9, "الفرض الثاني", "النقطة", "التغيب"),
        (11, "الأنشطة المندمجة", "النقطة", "التغيب"),
        (13, "ملاحظات الأستاذ", "-", "التغيب"),
    ]
    for col, group_title, sub1, sub2 in group_headers:
        for offset, sub in ((0, sub1), (1, sub2)):
            top = ws.cell(16, col + offset, group_title)
            top.font = Font(bold=True)
            top.alignment = CENTER_ALIGN
            top.fill = WHITE_FILL
            top.border = CELL_BORDER
            bottom = ws.cell(17, col + offset, sub)
            bottom.alignment = CENTER_ALIGN
            bottom.fill = WHITE_FILL
            bottom.border = CELL_BORDER

    # Hide technical rows 1, 2, 5, 15 while keeping them readable by Massar
    for hidden_row in (1, 2, 15):
        ws.row_dimensions[hidden_row].hidden = True

    # Student data rows starting at row 18
    start_row = 18
    for idx, student in enumerate(students):
        row = start_row + idx
        ws.merge_cells(start_row=row, start_column=4, end_row=row, end_column=5)

        full_name = str(student.get("fullName") or "").strip()
        if not full_name:
            family = str(student.get("familyName") or "").strip()
            first = str(student.get("firstName") or "").strip()
            full_name = f"{family} {first}".strip()

        ws.cell(row, 2, student.get("massarId") or "")
        ws.cell(row, 3, str(student.get("massarCode") or "").strip().upper())
        ws.cell(row, 4, full_name)
        ws.cell(row, 6, _format_birth_date(student.get("birthDate")))

        for col, score_key, abs_key in (
            (7, "exam1", "exam1Absent"),
            (9, "exam2", "exam2Absent"),
            (11, "activities", "activitiesAbsent"),
        ):
            score_val = student.get(score_key)
            if score_val is not None and score_val != "":
                sc = ws.cell(row, col, round(float(score_val), 2))
                sc.number_format = "0.00"
            if student.get(abs_key):
                ws.cell(row, col + 1, "مبرر")

        if student.get("remarks"):
            ws.cell(row, 13, str(student["remarks"]))

        for col in range(2, 15):
            cell = ws.cell(row, col)
            cell.border = CELL_BORDER
            cell.alignment = RIGHT_ALIGN if col in (4, 13) else CENTER_ALIGN

    end_row = start_row + max(len(students) - 1, 0)
    for col_letter in ("G", "I", "K"):
        dv = DataValidation(type="decimal", operator="between", formula1="0", formula2="20", allow_blank=True)
        ws.add_data_validation(dv)
        dv.add(f"{col_letter}{start_row}:{col_letter}{end_row}")

    # Sensible column widths
    widths = {
        "B": 12,
        "C": 16,
        "D": 18,
        "E": 14,
        "F": 14,
        "G": 11,
        "H": 9,
        "I": 11,
        "J": 9,
        "K": 13,
        "L": 9,
        "M": 18,
        "N": 9,
    }
    for letter, width in widths.items():
        ws.column_dimensions[letter].width = width


def _build_hidden_data_sheet(wb: Workbook) -> None:
    data_ws = wb.create_sheet(title="Data")
    data_ws.cell(1, 1, "")
    data_ws.cell(2, 1, "مبرر")
    data_ws.sheet_state = "hidden"


def export_notes_cc(payload: dict[str, Any], output_path: str) -> Path:
    """Validates payload and writes a Massar-compatible NotesCC workbook."""
    errors = validate_export_payload(payload)
    if errors:
        raise ValueError("Export validation failed:\n- " + "\n- ".join(errors))

    wb = Workbook()
    _build_notes_cc_sheet(wb, payload)
    _build_hidden_data_sheet(wb)

    destination = Path(output_path)
    destination.parent.mkdir(parents=True, exist_ok=True)
    wb.save(destination)
    return destination


def main() -> int:
    parser = argparse.ArgumentParser(description="Export class grades JSON to Massar-compatible NotesCC .xlsx.")
    parser.add_argument("--input", required=True, help="Path to input JSON file.")
    parser.add_argument("--output", required=True, help="Path to output .xlsx file.")
    args = parser.parse_args()

    payload = json.loads(Path(args.input).read_text(encoding="utf-8"))
    out = export_notes_cc(payload, args.output)
    print(f"Exported Massar workbook to {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
