# ExcelSystem (Python)

Handles Moroccan **Massar** Excel import and export workflows.

## Components

- `Parser/parser.py` — Parses `ListEleve*.xlsx` workbooks, extracts school/class metadata and students, validates headers and formats, detects duplicate Massar codes, and emits JSON.
- `Parser/classes.txt` — Default worksheet list matching `ListEleve_20240408.xlsx` (`3APIC-1` .. `3APIC-8`, `3ASCPMBA-1`).
- `Exporter/exporter.py` — Validates class grades JSON and generates a Massar-compatible `NotesCC` `.xlsx` workbook (including RTL layout, `#1#`/`#2#`/`#4#`/`#100#` markers, hidden `Data` sheet, `0.00` formatting, and `0–20` data validation).

## Usage

```bash
# Parse all classes from ListEleve*.xlsx
python3 Parser/parser.py --input Parser/ListEleve_20240408.xlsx --classes Parser/classes.txt --output students.json

# Export class grades to Massar-compatible NotesCC workbook
python3 Exporter/exporter.py --input grades.json --output export_notesCC_3APIC-1.xlsx

# Run tests
pytest tests/
```
