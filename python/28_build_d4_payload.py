"""
Build D4 Charges Payload — Transform to D4 Phase
Used by the Transform Lambda (SF_SOURCE_ETL_2). Takes validated source records
and maps them to the standard D4 payload using three config files loaded from S3:
  - field-mapping.json   (source field → D4 field)
  - chargecode-map.json  (source charge type → MyBSS ChargeCode)
  - fa-msisdn.json       (Financial Account → MSISDN)

Static D4 fields set here:
  chargeType = DBT, chargeOrigin = ML, eventType = OC,
  businessEntity = 0, serviceReceiverType = B, amountCurrency = PHP
"""

from datetime import datetime, timezone


# Static fields that never change regardless of source.
D4_STATIC_FIELDS = {
    "chargeType":           "DBT",
    "chargeOrigin":         "ML",
    "eventType":            "OC",
    "businessEntity":       0,
    "serviceReceiverType":  "B",
    "amountCurrency":       "PHP",
}


def _date_to_unix(date_str: str) -> int:
    for fmt in ["%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%d/%m/%Y"]:
        try:
            dt = datetime.strptime(date_str, fmt).replace(tzinfo=timezone.utc)
            return int(dt.timestamp())
        except ValueError:
            continue
    raise ValueError(f"Cannot parse effectiveDate: {date_str!r}")


def map_record_to_d4(
    source_record: dict[str, str],
    field_mapping: dict[str, str],
    chargecode_map: dict[str, str],
    fa_msisdn: dict[str, str],
    source_invoice_ref: str = "",
) -> dict[str, object]:
    """
    Map one validated source record to the D4 payload schema.

    field_mapping keys are source field names; values are D4 field names.
    Special value '__chargecode_lookup__' triggers a chargeCode lookup.
    """
    d4: dict[str, object] = {}

    for source_field, d4_field in field_mapping.items():
        value = source_record.get(source_field, "")

        if d4_field == "__chargecode_lookup__":
            d4["chargeCode"] = chargecode_map.get(value, value)
        elif d4_field == "amount":
            d4["amount"] = float(value)
        elif d4_field == "effectiveDate":
            d4["effectiveDate"] = _date_to_unix(value)
        elif d4_field == "accountNumber":
            d4["accountNumber"] = value
            d4["msisdn"] = fa_msisdn.get(value, "")
        else:
            d4[d4_field] = value

    if source_invoice_ref:
        d4["sourceInvoiceRef"] = source_invoice_ref

    d4.update(D4_STATIC_FIELDS)
    return d4


def build_d4_payload(
    validated_records: list[dict[str, str]],
    field_mapping: dict[str, str],
    chargecode_map: dict[str, str],
    fa_msisdn: dict[str, str],
) -> list[dict[str, object]]:
    """Transform all validated records into a D4 payload list."""
    return [
        map_record_to_d4(r, field_mapping, chargecode_map, fa_msisdn)
        for r in validated_records
    ]


if __name__ == "__main__":
    import json

    validated = [
        {"FA_No": "FA-001", "ChargeType": "DATA_CHARGE", "Amount": "500.00", "EffectiveDate": "2026-04-01"},
        {"FA_No": "FA-002", "ChargeType": "SMS_CHARGE",  "Amount": "150.00", "EffectiveDate": "2026-04-02"},
    ]

    field_mapping_cfg = {
        "FA_No":         "accountNumber",
        "Amount":        "amount",
        "EffectiveDate": "effectiveDate",
        "ChargeType":    "__chargecode_lookup__",
    }

    chargecode_cfg = {
        "DATA_CHARGE": "OTC001",
        "SMS_CHARGE":  "OTC002",
    }

    fa_msisdn_cfg = {
        "FA-001": "09171234567",
        "FA-002": "09181234567",
    }

    d4_payload = build_d4_payload(validated, field_mapping_cfg, chargecode_cfg, fa_msisdn_cfg)
    print(json.dumps(d4_payload, indent=2))
