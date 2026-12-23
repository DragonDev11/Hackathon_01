"""Massar student list (ListEleve*.xlsx) parser and validator.

Extracts class metadata and student records from Massar Excel exports,
validates required headers and field formats, detects duplicate or invalid
entries, and outputs structured JSON ready for preview and database import.
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any

import pandas as pd

SUPPORTED_EXTENSIONS = {".xlsx", ".xls", ".xlsm"}
MASSAR_CODE_PATTERN = re.compile(r"^[A-Z]\d{9}$")

EXPECTED_HEADERS = {
    "order": "ر.ت",
    "massar_code": "الرمز",
    "family_name": "النسب",
    "first_name": "الإسم",
    "gender": "النوع",
    "birth_date": "تاريخ الإزدياد",
    "birth_place": "مكان الازدياد",
}

GENDER_MAP = {
    "ذكر": "MALE",
    "m": "MALE",
    "male": "MALE",
    "masculin": "MALE",
    "أنثى": "FEMALE",
    "انثى": "FEMALE",
    "f": "FEMALE",
    "female": "FEMALE",
    "féminin": "FEMALE",
    "feminin": "FEMALE",
}

DEFAULT_START_ROW = 10  # 0-based index (Excel row 11, directly under row 10 header)
DEFAULT_HEADER_ROW = 9  # 0-based index (Excel row 10)
DEFAULT_COLUMNS = [
    "order",
    "massarCode",
    "familyName",
    "firstName",
    "gender",
    "birthDate",
    "birthPlace",
]


@dataclass
class ParseRequest:
    """Configuration for parsing a single worksheet into structured dicts."""

    path: str
    sheet_name: str
    object_name: str = "STUDENT"
    columns: list[str] = field(default_factory=lambda: list(DEFAULT_COLUMNS))
    start_row: int = DEFAULT_START_ROW
    start_column: int = 0
    end_column: int = 6


@dataclass
class MapRequest:
    """Maps a 2D array of spreadsheet cells to named records."""

    values: list[list[Any]]
    object_name: str
    columns: list[str]
    start_row: int = DEFAULT_START_ROW
    start_column: int = 0
    end_column: int = 0

    def map_to_objects(self) -> list[dict[str, Any]]:
        start_col = max(0, self.start_column)
        if self.end_column >= start_col and self.end_column > 0:
            max_cols = min(len(self.columns), self.end_column - start_col + 1)
        else:
            max_cols = len(self.columns)

        records: list[dict[str, Any]] = []
        for row_idx, row in enumerate(self.values):
            if row_idx < self.start_row:
                continue
            if _is_empty_row(row, start_col, max_cols):
                continue
            fields: dict[str, Any] = {}
            for offset in range(max_cols):
                col_idx = start_col + offset
                value = row[col_idx] if col_idx < len(row) else None
                fields[self.columns[offset]] = _clean_cell_value(value)
            records.append({"name": self.object_name, "rowNumber": row_idx + 1, "fields": fields})
        return records


@dataclass
class ValidationIssue:
    """Represents an invalid or duplicate entry found during parsing."""

    sheet: str
    row_number: int
    code: str
    message: str
    massar_code: str | None = None


def _clean_cell_value(value: Any) -> Any:
    if value is None or (isinstance(value, float) and pd.isna(value)):
        return None
    if isinstance(value, (pd.Timestamp, dt.datetime, dt.date)):
        return value.strftime("%Y-%m-%d")
    if isinstance(value, str):
        cleaned = " ".join(value.replace("\t", " ").strip().split())
        return cleaned if cleaned else None
    return value


def _is_empty_row(row: list[Any], start_col: int, max_cols: int) -> bool:
    for offset in range(max_cols):
        col_idx = start_col + offset
        if col_idx < len(row) and _clean_cell_value(row[col_idx]) is not None:
            return False
    return True


def is_valid_excel_path(path: str) -> bool:
    """Checks that path exists, is a regular file, and has a supported Excel extension."""
    if not path or not isinstance(path, str):
        return False
    file_path = Path(path)
    return file_path.is_file() and file_path.suffix.lower() in SUPPORTED_EXTENSIONS


def load_wanted_sheets(sheets_path: str | None) -> list[str] | None:
    """Loads requested worksheet names from a text file, one per line."""
    if not sheets_path:
        return None
    file_path = Path(sheets_path)
    if not file_path.is_file():
        return None
    with file_path.open("r", encoding="utf-8") as handle:
        return [line.strip() for line in handle if line.strip() and not line.strip().startswith("#")]


def open_sheet(path: str, sheet_name: str) -> pd.DataFrame | None:
    """Reads a worksheet without assuming row 0 is the column header."""
    engine = "calamine" if _can_use_calamine() else "openpyxl"
    dataframe = pd.read_excel(path, sheet_name=sheet_name, header=None, engine=engine)
    if dataframe.empty:
        return None
    return dataframe


def _can_use_calamine() -> bool:
    try:
        import python_calamine  # noqa: F401

        return True
    except ImportError:
        return False


def extract_metadata(dataframe: pd.DataFrame) -> dict[str, str | None]:
    """Extracts Moroccan Massar ListEleve header metadata from rows 5-8 (0-based 4-7)."""

    def cell(row: int, col: int) -> str | None:
        if row >= len(dataframe.index) or col >= len(dataframe.columns):
            return None
        val = _clean_cell_value(dataframe.iat[row, col])
        return str(val) if val is not None else None

    return {
        "academy": cell(4, 2),
        "municipality": cell(4, 6),
        "province": cell(5, 2),
        "school": cell(5, 6),
        "level": cell(6, 2),
        "schoolYear": cell(6, 6),
        "className": cell(7, 2),
    }


def validate_headers(dataframe: pd.DataFrame, header_row: int = DEFAULT_HEADER_ROW) -> list[str]:
    """Verifies that the expected Massar ListEleve Arabic column headers are present."""
    if header_row >= len(dataframe.index):
        return [f"Missing header row at Excel row {header_row + 1}."]

    actual = [
        (_clean_cell_value(dataframe.iat[header_row, col]) or "")
        for col in range(min(len(DEFAULT_COLUMNS), len(dataframe.columns)))
    ]
    errors: list[str] = []
    required_indices = [
        (1, EXPECTED_HEADERS["massar_code"]),
        (2, EXPECTED_HEADERS["family_name"]),
        (3, EXPECTED_HEADERS["first_name"]),
        (4, EXPECTED_HEADERS["gender"]),
        (5, EXPECTED_HEADERS["birth_date"]),
    ]
    for idx, expected in required_indices:
        value = str(actual[idx]) if idx < len(actual) else ""
        if expected not in value:
            errors.append(
                f"Expected header '{expected}' in column {idx + 1} (row {header_row + 1}), found '{value}'."
            )
    return errors


def normalize_gender(raw_gender: Any) -> str | None:
    if raw_gender is None:
        return None
    key = str(raw_gender).strip().lower()
    return GENDER_MAP.get(key)


def normalize_birth_date(raw_date: Any) -> str | None:
    if raw_date is None:
        return None
    if isinstance(raw_date, (pd.Timestamp, dt.datetime, dt.date)):
        return raw_date.strftime("%Y-%m-%d")
    text = str(raw_date).strip()
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            return dt.datetime.strptime(text, fmt).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def normalize_and_validate_student(
    sheet_name: str,
    row_number: int,
    raw_fields: dict[str, Any],
    seen_codes: set[str],
) -> tuple[dict[str, Any] | None, list[ValidationIssue]]:
    """Normalizes a parsed student row and collects validation or duplicate issues."""
    issues: list[ValidationIssue] = []

    massar_code = raw_fields.get("massarCode")
    family_name = raw_fields.get("familyName")
    first_name = raw_fields.get("firstName")
    gender_raw = raw_fields.get("gender")
    birth_date_raw = raw_fields.get("birthDate")
    birth_place = raw_fields.get("birthPlace")

    if not massar_code:
        issues.append(ValidationIssue(sheet_name, row_number, "MISSING_MASSAR_CODE", "Missing Massar code."))
    else:
        massar_code = str(massar_code).upper()
        if not MASSAR_CODE_PATTERN.match(massar_code):
            issues.append(
                ValidationIssue(
                    sheet_name,
                    row_number,
                    "INVALID_MASSAR_CODE",
                    f"Massar code '{massar_code}' does not match format [A-Z][0-9]{{9}}.",
                    massar_code,
                )
            )
        if massar_code in seen_codes:
            issues.append(
                ValidationIssue(
                    sheet_name,
                    row_number,
                    "DUPLICATE_MASSAR_CODE",
                    f"Duplicate Massar code '{massar_code}'.",
                    massar_code,
                )
            )
            return None, issues
        seen_codes.add(massar_code)

    if not family_name:
        issues.append(
            ValidationIssue(sheet_name, row_number, "MISSING_FAMILY_NAME", "Missing family name.", massar_code)
        )
    if not first_name:
        issues.append(
            ValidationIssue(sheet_name, row_number, "MISSING_FIRST_NAME", "Missing first name.", massar_code)
        )

    gender = normalize_gender(gender_raw)
    if gender_raw and gender is None:
        issues.append(
            ValidationIssue(
                sheet_name,
                row_number,
                "INVALID_GENDER",
                f"Unrecognized gender value '{gender_raw}'.",
                massar_code,
            )
        )

    birth_date = normalize_birth_date(birth_date_raw)
    if birth_date_raw and birth_date is None:
        issues.append(
            ValidationIssue(
                sheet_name,
                row_number,
                "INVALID_BIRTH_DATE",
                f"Unrecognized birth date value '{birth_date_raw}'.",
                massar_code,
            )
        )

    has_blocking_error = any(
        issue.code in {"MISSING_MASSAR_CODE", "MISSING_FAMILY_NAME", "MISSING_FIRST_NAME", "DUPLICATE_MASSAR_CODE"}
        for issue in issues
    )
    if has_blocking_error:
        return None, issues

    student = {
        "massarCode": massar_code,
        "familyName": str(family_name),
        "firstName": str(first_name),
        "gender": gender,
        "birthDate": birth_date,
        "birthPlace": str(birth_place) if birth_place else None,
        "className": sheet_name,
    }
    return student, issues


def parse_sheet(request: ParseRequest, seen_codes: set[str] | None = None) -> dict[str, Any]:
    """Parses and validates a single Massar ListEleve worksheet."""
    dataframe = open_sheet(request.path, request.sheet_name)
    if dataframe is None:
        return {
            "sheetName": request.sheet_name,
            "metadata": {},
            "students": [],
            "issues": [asdict(ValidationIssue(request.sheet_name, 0, "EMPTY_SHEET", "Worksheet is empty."))],
        }

    metadata = extract_metadata(dataframe)
    header_errors = validate_headers(dataframe)
    issues: list[ValidationIssue] = [
        ValidationIssue(request.sheet_name, DEFAULT_HEADER_ROW + 1, "INVALID_HEADER", err)
        for err in header_errors
    ]
    if header_errors:
        return {
            "sheetName": request.sheet_name,
            "metadata": metadata,
            "students": [],
            "issues": [asdict(i) for i in issues],
        }

    map_req = MapRequest(
        values=dataframe.values.tolist(),
        object_name=request.object_name,
        columns=request.columns,
        start_row=request.start_row,
        start_column=request.start_column,
        end_column=request.end_column,
    )
    raw_objects = map_req.map_to_objects()

    codes = seen_codes if seen_codes is not None else set()
    students: list[dict[str, Any]] = []
    for obj in raw_objects:
        student, row_issues = normalize_and_validate_student(
            metadata.get("className") or request.sheet_name,
            obj["rowNumber"],
            obj["fields"],
            codes,
        )
        issues.extend(row_issues)
        if student is not None:
            students.append(student)

    return {
        "sheetName": request.sheet_name,
        "metadata": metadata,
        "students": students,
        "issues": [asdict(i) for i in issues],
    }


def parse_file(
    excel_path: str,
    sheets_path: str | None = None,
    object_name: str = "STUDENT",
    start_row_index: int = DEFAULT_START_ROW,
    start_column_index: int = 0,
    end_column_index: int = 6,
) -> dict[str, Any]:
    """Parses all selected (or all) worksheets of a Massar ListEleve workbook."""
    if not is_valid_excel_path(excel_path):
        raise FileNotFoundError(f"Invalid or missing Excel file: {excel_path}")

    with pd.ExcelFile(excel_path, engine="calamine" if _can_use_calamine() else "openpyxl") as excel_file:
        available_sheets = list(excel_file.sheet_names)

    wanted_sheets = load_wanted_sheets(sheets_path)
    selected_sheets = [s for s in available_sheets if wanted_sheets is None or s in wanted_sheets]

    seen_codes: set[str] = set()
    classes: list[dict[str, Any]] = []
    all_issues: list[dict[str, Any]] = []
    total_students = 0

    for sheet_name in selected_sheets:
        req = ParseRequest(
            path=excel_path,
            sheet_name=sheet_name,
            object_name=object_name,
            columns=list(DEFAULT_COLUMNS),
            start_row=start_row_index,
            start_column=start_column_index,
            end_column=end_column_index,
        )
        result = parse_sheet(req, seen_codes=seen_codes)
        classes.append(result)
        all_issues.extend(result["issues"])
        total_students += len(result["students"])

    return {
        "sourceFile": os.path.basename(excel_path),
        "availableSheets": available_sheets,
        "parsedSheets": selected_sheets,
        "totalStudents": total_students,
        "totalIssues": len(all_issues),
        "classes": classes,
        "issues": all_issues,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Parse Massar ListEleve*.xlsx into validated JSON.")
    parser.add_argument(
        "--input",
        default=str(Path(__file__).with_name("ListEleve_20240408.xlsx")),
        help="Path to the Massar ListEleve Excel file.",
    )
    parser.add_argument(
        "--classes",
        default=None,
        help="Optional path to a text file listing sheet names to parse (one per line).",
    )
    parser.add_argument("--output", default=None, help="Optional output JSON file path.")
    args = parser.parse_args()

    result = parse_file(args.input, args.classes)
    payload = json.dumps(result, ensure_ascii=False, indent=2)
    if args.output:
        Path(args.output).write_text(payload, encoding="utf-8")
    else:
        print(payload)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
