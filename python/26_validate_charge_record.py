"""
Validate a Charge Record
Used by the Parse and Validate Lambda. Every record extracted from CSV, XML, or
JSON is run through these checks before being passed to the Transform Lambda.
Failed records are sent to the SQS Dead Letter Queue with a rejection reason.

Validation rules (from the solution design doc):
  1. Required fields present (FA_No, Amount, ChargeType, EffectiveDate)
  2. Amount is positive (PHP)
  3. FA number exists in the FA-MSISDN lookup
  4. Date format is valid (YYYY-MM-DD)
  5. No duplicate references within this batch
"""

from datetime import datetime


REQUIRED_FIELDS = ["FA_No", "ChargeType", "Amount", "EffectiveDate"]
DATE_FORMAT = "%Y-%m-%d"


def validate_record(
    record: dict[str, str],
    fa_msisdn_lookup: dict[str, str],
    seen_references: set[str],
) -> list[str]:
    """
    Validate a single charge record.
    Returns a list of rejection reasons; empty list means the record is valid.
    """
    reasons: list[str] = []

    # 1. Required fields
    for field in REQUIRED_FIELDS:
        if not record.get(field, "").strip():
            reasons.append(f"Missing required field: {field}")

    # 2. Positive amount
    try:
        amount = float(record.get("Amount", "0"))
        if amount <= 0:
            reasons.append(f"Amount must be positive, got: {amount}")
    except ValueError:
        reasons.append(f"Amount is not a valid number: {record.get('Amount')}")

    # 3. FA number exists in lookup
    fa_no = record.get("FA_No", "").strip()
    if fa_no and fa_no not in fa_msisdn_lookup:
        reasons.append(f"FA_No not found in FA-MSISDN lookup: {fa_no}")

    # 4. Date format
    date_str = record.get("EffectiveDate", "").strip()
    if date_str:
        try:
            datetime.strptime(date_str, DATE_FORMAT)
        except ValueError:
            reasons.append(f"EffectiveDate not in YYYY-MM-DD format: {date_str}")

    # 5. Duplicate reference check (FA_No + EffectiveDate + ChargeType as composite key)
    ref_key = f"{fa_no}|{record.get('ChargeType', '')}|{date_str}"
    if ref_key in seen_references:
        reasons.append(f"Duplicate record reference: {ref_key}")
    else:
        seen_references.add(ref_key)

    return reasons


def validate_batch(
    records: list[dict[str, str]],
    fa_msisdn_lookup: dict[str, str],
) -> tuple[list[dict[str, str]], list[dict[str, object]]]:
    """
    Validate all records in a batch.
    Returns (valid_records, rejected_records).
    Each rejected record includes a 'rejection_reasons' field.
    """
    valid: list[dict[str, str]] = []
    rejected: list[dict[str, object]] = []
    seen: set[str] = set()

    for record in records:
        reasons = validate_record(record, fa_msisdn_lookup, seen)
        if reasons:
            rejected.append({**record, "rejection_reasons": reasons})
        else:
            valid.append(record)

    return valid, rejected


if __name__ == "__main__":
    fa_lookup = {"FA-001": "09171234567", "FA-002": "09181234567"}

    batch = [
        {"FA_No": "FA-001", "ChargeType": "DATA_CHARGE", "Amount": "500.00", "EffectiveDate": "2026-04-01"},
        {"FA_No": "FA-999", "ChargeType": "SMS_CHARGE",  "Amount": "150.00", "EffectiveDate": "2026-04-02"},  # bad FA
        {"FA_No": "FA-002", "ChargeType": "SMS_CHARGE",  "Amount": "-50",    "EffectiveDate": "2026-04-02"},  # negative
        {"FA_No": "FA-001", "ChargeType": "DATA_CHARGE", "Amount": "500.00", "EffectiveDate": "2026-04-01"},  # duplicate
    ]

    valid_records, rejected_records = validate_batch(batch, fa_lookup)
    print(f"Valid: {len(valid_records)}, Rejected: {len(rejected_records)}")
    for r in rejected_records:
        print(r)
