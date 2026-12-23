"""Tests for Massar Excel parser and exporter."""

from pathlib import Path
import sys

import openpyxl
import pytest

EXCEL_SYSTEM_DIR = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(EXCEL_SYSTEM_DIR / "Parser"))
sys.path.insert(0, str(EXCEL_SYSTEM_DIR / "Exporter"))

import exporter  # noqa: E402
import parser  # noqa: E402

SAMPLE_LIST_ELEVE = EXCEL_SYSTEM_DIR / "Parser" / "ListEleve_20240408.xlsx"
SAMPLE_CLASSES = EXCEL_SYSTEM_DIR / "Parser" / "classes.txt"


def test_parse_real_list_eleve_file():
    result = parser.parse_file(str(SAMPLE_LIST_ELEVE), str(SAMPLE_CLASSES))
    assert len(result["parsedSheets"]) == 9
    assert result["totalStudents"] == 322
    assert result["totalIssues"] == 0

    first_class = result["classes"][0]
    assert first_class["sheetName"] == "3APIC-1"
    assert first_class["metadata"]["school"] == "إعدادية أنوال"
    assert first_class["metadata"]["schoolYear"] == "2023/2024"
    first_student = first_class["students"][0]
    assert first_student["massarCode"] == "E156014836"
    assert first_student["gender"] == "MALE"
    assert first_student["birthDate"] == "2010-02-15"


def test_duplicate_and_invalid_detection():
    seen: set[str] = set()
    student, issues = parser.normalize_and_validate_student(
        "3APIC-1",
        11,
        {
            "massarCode": "E156014836",
            "familyName": "Test",
            "firstName": "User",
            "gender": "ذكر",
            "birthDate": "2010-02-15",
            "birthPlace": "Sidi Kacem",
        },
        seen,
    )
    assert student is not None
    assert issues == []

    dup_student, dup_issues = parser.normalize_and_validate_student(
        "3APIC-1",
        12,
        {
            "massarCode": "E156014836",
            "familyName": "Test",
            "firstName": "Duplicate",
            "gender": "أنثى",
            "birthDate": "2010-01-01",
            "birthPlace": None,
        },
        seen,
    )
    assert dup_student is None
    assert any(issue.code == "DUPLICATE_MASSAR_CODE" for issue in dup_issues)


def test_export_massar_notes_cc_and_validation(tmp_path: Path):
    payload = {
        "metadata": {
            "academy": "الرباط - سلا - القنيطرة",
            "province": "إقليم: سيدي قاسم",
            "school": "إعدادية أنوال",
            "level": "الثالثة إعدادي مسار دولي",
            "className": "3APIC-1",
            "professorName": "Professor Test",
            "subjectName": "التكنولوجيا",
            "schoolYear": "2023/2024",
            "semesterNumber": 1,
            "subjectCode": "#0033#",
        },
        "students": [
            {
                "massarId": 10001474,
                "massarCode": "E156014836",
                "familyName": "بوطاهري",
                "firstName": "أحمد إياد",
                "birthDate": "2010-02-15",
                "exam1": 15.5,
                "exam2": 14.0,
                "activities": 18.0,
                "remarks": "حسن",
            }
        ],
    }

    output_file = tmp_path / "export_notesCC_3APIC-1.xlsx"
    exporter.export_notes_cc(payload, str(output_file))

    wb = openpyxl.load_workbook(output_file)
    assert wb.sheetnames == ["NotesCC", "Data"]
    assert wb["Data"].sheet_state == "hidden"
    assert wb["Data"]["A2"].value == "مبرر"

    ws = wb["NotesCC"]
    assert ws.sheet_view.rightToLeft is True
    assert ws["G15"].value == "#1#"
    assert ws["I15"].value == "#2#"
    assert ws["K15"].value == "#4#"
    assert ws["M15"].value == "#100#"
    assert ws["C18"].value == "E156014836"
    assert ws["F18"].value == "15-02-2010"
    assert ws["G18"].value == 15.5
    assert ws["I18"].value == 14.0
    assert ws["K18"].value == 18.0


def test_export_rejects_out_of_range_scores(tmp_path: Path):
    bad_payload = {
        "metadata": {"className": "3APIC-1"},
        "students": [
            {
                "massarCode": "E156014836",
                "fullName": "Bad Score",
                "exam1": 25.0,
            }
        ],
    }
    with pytest.raises(ValueError, match="out of range"):
        exporter.export_notes_cc(bad_payload, str(tmp_path / "bad.xlsx"))
