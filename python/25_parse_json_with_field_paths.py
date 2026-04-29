"""
Config-Driven JSON Parsing with JSONPath-style key access
Used by the Parse and Validate Lambda when format.json says file_type = JSON.
Source systems M360 and OGW may drop JSON files. The path expressions in
format.json describe where each field lives in the JSON structure — supports
nested keys using dot notation (e.g. "billing.fa_number").
No third-party library required; uses standard Python dict traversal.
"""

from typing import Any, Union


def _get_nested(obj: Any, dotted_path: str) -> str:
    """Traverse a nested dict using dot-separated key path."""
    keys = dotted_path.split(".")
    for key in keys:
        if isinstance(obj, dict):
            obj = obj.get(key)
        else:
            return ""
    return str(obj).strip() if obj is not None else ""


def parse_json_with_config(
    payload: Union[list, dict], format_config: dict
) -> list:
    """
    Extract records from a JSON payload using field paths in format.json.

    format_config example:
        {
            "file_type": "JSON",
            "records_path": "charges",
            "fields": {
                "FA_No":         "account.fa_number",
                "ChargeType":    "charge_type",
                "Amount":        "amount",
                "EffectiveDate": "billing_date"
            }
        }
    """
    records_path = format_config.get("records_path", "")
    field_paths: dict[str, str] = format_config.get("fields", {})

    if records_path and isinstance(payload, dict):
        raw_list = payload.get(records_path, [])
    elif isinstance(payload, list):
        raw_list = payload
    else:
        raw_list = [payload]

    rows: list[dict[str, str]] = []
    for item in raw_list:
        row = {field: _get_nested(item, path) for field, path in field_paths.items()}
        rows.append(row)

    return rows


if __name__ == "__main__":
    sample_payload = {
        "charges": [
            {"account": {"fa_number": "FA-001"}, "charge_type": "DATA_CHARGE", "amount": "500.00", "billing_date": "2026-04-01"},
            {"account": {"fa_number": "FA-002"}, "charge_type": "SMS_CHARGE",  "amount": "150.00", "billing_date": "2026-04-02"},
        ]
    }

    config = {
        "file_type": "JSON",
        "records_path": "charges",
        "fields": {
            "FA_No":         "account.fa_number",
            "ChargeType":    "charge_type",
            "Amount":        "amount",
            "EffectiveDate": "billing_date",
        },
    }

    records = parse_json_with_config(sample_payload, config)
    for r in records:
        print(r)
