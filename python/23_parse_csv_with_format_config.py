"""
Config-Driven CSV Parsing
Used by the Parse and Validate Lambda when format.json says file_type = CSV.
Source systems M360 and RCS/RBM drop CSV files. The column names come from
format.json so no code changes are needed when a new project onboards.
"""

import csv
import io


def parse_csv_with_config(raw_content: str, format_config: dict) -> list[dict[str, str]]:
    """
    Parse a CSV string using the fields declared in format.json.

    format_config example:
        {
            "file_type": "CSV",
            "delimiter": ",",
            "encoding": "utf-8",
            "fields": ["FA_No", "ChargeType", "Amount", "EffectiveDate"]
        }

    Returns a list of dicts where each key is the column header from the file.
    """
    delimiter = format_config.get("delimiter", ",")
    reader = csv.DictReader(io.StringIO(raw_content), delimiter=delimiter)
    rows: list[dict[str, str]] = []

    for row in reader:
        # Keep only the fields declared in format.json; ignore extras.
        declared_fields = format_config.get("fields", list(row.keys()))
        filtered = {field: row.get(field, "").strip() for field in declared_fields}
        rows.append(filtered)

    return rows


if __name__ == "__main__":
    sample_csv = """FA_No,ChargeType,Amount,EffectiveDate
FA-001,DATA_CHARGE,500.00,2026-04-01
FA-002,SMS_CHARGE,150.00,2026-04-02
"""

    config = {
        "file_type": "CSV",
        "delimiter": ",",
        "encoding": "utf-8",
        "fields": ["FA_No", "ChargeType", "Amount", "EffectiveDate"],
    }

    records = parse_csv_with_config(sample_csv, config)
    for r in records:
        print(r)
