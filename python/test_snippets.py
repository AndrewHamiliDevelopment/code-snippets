"""
Unit tests for the IoTA ETL Python snippets.

Run inside the virtual environment:

    cd python/
    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt
    python -m pytest test_snippets.py -v   # if pytest is installed
    # — or without pytest —
    python -m unittest test_snippets -v
"""

import sys
import os
import importlib.util
import unittest

# ---------------------------------------------------------------------------
# Snippet files start with digits, so they cannot be imported with a plain
# 'import' statement. This helper loads them by absolute file path.
# ---------------------------------------------------------------------------
_HERE = os.path.dirname(os.path.abspath(__file__))

def _load(filename):
    """Load a snippet module by filename, e.g. '09_transform_records.py'."""
    path   = os.path.join(_HERE, filename)
    name   = filename.replace(".py", "").replace("-", "_")
    spec   = importlib.util.spec_from_file_location(name, path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

# ---------------------------------------------------------------------------
# Helpers shared across test cases
# ---------------------------------------------------------------------------
SAMPLE_CSV = "FA_No,ChargeType,Amount,EffectiveDate\nFA-001,DATA_CHARGE,500.00,2026-04-01\nFA-002,SMS_CHARGE,150.00,2026-04-02\n"

FA_MSISDN  = {"FA-001": "09171234567", "FA-002": "09181234567"}

FIELD_MAPPING = {
    "FA_No":         "accountNumber",
    "Amount":        "amount",
    "EffectiveDate": "effectiveDate",
    "ChargeType":    "__chargecode_lookup__",
}

CHARGECODE_MAP = {"DATA_CHARGE": "OTC001", "SMS_CHARGE": "OTC002"}

FORMAT_CONFIG = {
    "file_type": "CSV",
    "delimiter": ",",
    "fields":    ["FA_No", "ChargeType", "Amount", "EffectiveDate"],
}


# ===========================================================================
# 09 — transform_records
# ===========================================================================
class TestTransformRecords(unittest.TestCase):
    def setUp(self):
        m = _load('09_transform_records.py')
        self.transform = m.transform_records

    def test_title_case_name(self):
        result = self.transform([{"Name": "john doe", "Address": "pasig", "Age": "25"}])
        self.assertEqual(result[0]["name"], "John Doe")

    def test_strips_whitespace(self):
        result = self.transform([{"Name": " Ana ", "Address": " Makati ", "Age": "30"}])
        self.assertEqual(result[0]["address"], "Makati")

    def test_age_cast_to_int(self):
        result = self.transform([{"Name": "Bob", "Address": "", "Age": "22"}])
        self.assertIsInstance(result[0]["age"], int)
        self.assertEqual(result[0]["age"], 22)

    def test_loaded_at_present(self):
        result = self.transform([{"Name": "Bob", "Address": "", "Age": "22"}])
        self.assertIn("loaded_at", result[0])

    def test_empty_input(self):
        self.assertEqual(self.transform([]), [])


# ===========================================================================
# 10 — filter_and_deduplicate
# ===========================================================================
class TestFilterAndDeduplicate(unittest.TestCase):
    def setUp(self):
        m = _load('10_filter_and_deduplicate.py')
        self.filter  = m.filter_valid_age
        self.dedup   = m.deduplicate_by_key

    def test_filter_removes_underage(self):
        rows = [{"name": "Ana", "age": 16}, {"name": "Bob", "age": 20}]
        self.assertEqual(len(self.filter(rows)), 1)

    def test_filter_boundary_included(self):
        rows = [{"name": "Ana", "age": 18}]
        self.assertEqual(len(self.filter(rows, min_age=18)), 1)

    def test_dedup_removes_second(self):
        rows = [{"name": "John"}, {"name": "John"}, {"name": "Ana"}]
        result = self.dedup(rows, "name")
        self.assertEqual(len(result), 2)

    def test_dedup_preserves_first(self):
        rows = [{"name": "John", "score": 1}, {"name": "John", "score": 2}]
        result = self.dedup(rows, "name")
        self.assertEqual(result[0]["score"], 1)


# ===========================================================================
# 11 — merge_datasets
# ===========================================================================
class TestMergeDatasets(unittest.TestCase):
    def setUp(self):
        m = _load('11_merge_datasets.py')
        self.join = m.inner_join

    def test_basic_inner_join(self):
        left  = [{"id": 1, "name": "John"}, {"id": 2, "name": "Ana"}]
        right = [{"uid": 1, "score": 90}]
        result = self.join(left, right, "id", "uid")
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0]["score"], 90)

    def test_no_match_returns_empty(self):
        left  = [{"id": 99}]
        right = [{"uid": 1}]
        self.assertEqual(self.join(left, right, "id", "uid"), [])

    def test_merged_keys_from_both_sides(self):
        left  = [{"id": 1, "name": "A"}]
        right = [{"uid": 1, "city": "Manila"}]
        result = self.join(left, right, "id", "uid")
        self.assertIn("city", result[0])
        self.assertIn("name", result[0])


# ===========================================================================
# 17 — data_quality_checks
# ===========================================================================
class TestDataQualityChecks(unittest.TestCase):
    def setUp(self):
        m = _load('17_data_quality_checks.py')
        self.required = m.check_required_fields
        self.non_neg  = m.check_non_negative

    def test_all_required_present(self):
        rows = [{"name": "John", "amount": 10}]
        self.assertEqual(self.required(rows, ["name", "amount"]), [])

    def test_missing_field_reported(self):
        rows = [{"name": ""}]
        issues = self.required(rows, ["name"])
        self.assertEqual(len(issues), 1)

    def test_negative_amount_flagged(self):
        rows = [{"amount": -5}]
        issues = self.non_neg(rows, "amount")
        self.assertEqual(len(issues), 1)

    def test_positive_amount_ok(self):
        rows = [{"amount": 100}]
        self.assertEqual(self.non_neg(rows, "amount"), [])

    def test_non_numeric_amount_flagged(self):
        rows = [{"amount": "N/A"}]
        issues = self.non_neg(rows, "amount")
        self.assertEqual(len(issues), 1)


# ===========================================================================
# 23 — parse_csv_with_format_config
# ===========================================================================
class TestParseCsvWithConfig(unittest.TestCase):
    def setUp(self):
        m = _load('23_parse_csv_with_format_config.py')
        self.parse = m.parse_csv_with_config

    def test_row_count(self):
        result = self.parse(SAMPLE_CSV, FORMAT_CONFIG)
        self.assertEqual(len(result), 2)

    def test_field_values(self):
        result = self.parse(SAMPLE_CSV, FORMAT_CONFIG)
        self.assertEqual(result[0]["FA_No"], "FA-001")
        self.assertEqual(result[0]["Amount"], "500.00")

    def test_extra_columns_ignored(self):
        csv_extra = "FA_No,ChargeType,Amount,EffectiveDate,ExtraCol\nFA-001,X,100,2026-01-01,IGNORED\n"
        result = self.parse(csv_extra, FORMAT_CONFIG)
        self.assertNotIn("ExtraCol", result[0])

    def test_custom_delimiter(self):
        csv_pipe = "FA_No|Amount\nFA-003|200\n"
        cfg = {"delimiter": "|", "fields": ["FA_No", "Amount"]}
        result = self.parse(csv_pipe, cfg)
        self.assertEqual(result[0]["FA_No"], "FA-003")


# ===========================================================================
# 25 — parse_json_with_field_paths
# ===========================================================================
class TestParseJsonWithFieldPaths(unittest.TestCase):
    def setUp(self):
        m = _load('25_parse_json_with_field_paths.py')
        self.parse = m.parse_json_with_config

    def _config(self):
        return {
            "records_path": "charges",
            "fields": {
                "FA_No":         "account.fa_number",
                "ChargeType":    "charge_type",
                "Amount":        "amount",
                "EffectiveDate": "billing_date",
            },
        }

    def test_nested_dot_notation(self):
        payload = {"charges": [{"account": {"fa_number": "FA-001"}, "charge_type": "X", "amount": "100", "billing_date": "2026-01-01"}]}
        result = self.parse(payload, self._config())
        self.assertEqual(result[0]["FA_No"], "FA-001")

    def test_missing_nested_key_returns_empty(self):
        payload = {"charges": [{"charge_type": "X", "amount": "100", "billing_date": "2026-01-01"}]}
        result = self.parse(payload, self._config())
        self.assertEqual(result[0]["FA_No"], "")


# ===========================================================================
# 26 — validate_charge_record
# ===========================================================================
class TestValidateChargeRecord(unittest.TestCase):
    def setUp(self):
        m = _load('26_validate_charge_record.py')
        self.validate_record = m.validate_record
        self.validate_batch  = m.validate_batch
        self.good = {"FA_No": "FA-001", "ChargeType": "DATA_CHARGE", "Amount": "500.00", "EffectiveDate": "2026-04-01"}

    def test_valid_record(self):
        reasons = self.validate_record(self.good, FA_MSISDN, set())
        self.assertEqual(reasons, [])

    def test_missing_required_field(self):
        bad = {**self.good, "FA_No": ""}
        reasons = self.validate_record(bad, FA_MSISDN, set())
        self.assertTrue(any("Missing" in r for r in reasons))

    def test_negative_amount(self):
        bad = {**self.good, "Amount": "-10"}
        reasons = self.validate_record(bad, FA_MSISDN, set())
        self.assertTrue(any("positive" in r for r in reasons))

    def test_unknown_fa_number(self):
        bad = {**self.good, "FA_No": "FA-999"}
        reasons = self.validate_record(bad, FA_MSISDN, set())
        self.assertTrue(any("FA-MSISDN" in r for r in reasons))

    def test_bad_date_format(self):
        bad = {**self.good, "EffectiveDate": "01/04/2026"}
        reasons = self.validate_record(bad, FA_MSISDN, set())
        self.assertTrue(any("YYYY-MM-DD" in r for r in reasons))

    def test_duplicate_detected(self):
        seen = set()
        self.validate_record(self.good, FA_MSISDN, seen)
        reasons = self.validate_record(self.good, FA_MSISDN, seen)
        self.assertTrue(any("Duplicate" in r for r in reasons))

    def test_batch_splits_valid_and_rejected(self):
        bad = {**self.good, "FA_No": "FA-999"}
        valid, rejected = self.validate_batch([self.good, bad], FA_MSISDN)
        self.assertEqual(len(valid), 1)
        self.assertEqual(len(rejected), 1)


# ===========================================================================
# 28 — build_d4_payload
# ===========================================================================
class TestBuildD4Payload(unittest.TestCase):
    def setUp(self):
        m = _load('28_build_d4_payload.py')
        self.build   = m.build_d4_payload
        self.statics = m.D4_STATIC_FIELDS

    def _run(self):
        records = [
            {"FA_No": "FA-001", "ChargeType": "DATA_CHARGE", "Amount": "500.00", "EffectiveDate": "2026-04-01"},
        ]
        return self.build(records, FIELD_MAPPING, CHARGECODE_MAP, FA_MSISDN)

    def test_static_fields_present(self):
        d4 = self._run()[0]
        for key, val in self.statics.items():
            self.assertEqual(d4[key], val)

    def test_chargecode_lookup(self):
        d4 = self._run()[0]
        self.assertEqual(d4["chargeCode"], "OTC001")

    def test_amount_is_float(self):
        d4 = self._run()[0]
        self.assertIsInstance(d4["amount"], float)

    def test_msisdn_resolved(self):
        d4 = self._run()[0]
        self.assertEqual(d4["msisdn"], "09171234567")

    def test_effective_date_is_unix(self):
        d4 = self._run()[0]
        self.assertIsInstance(d4["effectiveDate"], int)
        self.assertGreater(d4["effectiveDate"], 0)


# ===========================================================================
# 29 — convert_to_unix_timestamp
# ===========================================================================
class TestConvertToUnixTimestamp(unittest.TestCase):
    def setUp(self):
        m = _load('29_convert_to_unix_timestamp.py')
        self.to_unix  = m.date_str_to_unix
        self.to_str   = m.unix_to_date_str
        self.flexible = m.parse_flexible_date

    def test_iso_date(self):
        # Verify the result is a valid positive Unix timestamp for 2026-04-01.
        ts = self.to_unix('2026-04-01')
        self.assertIsInstance(ts, int)
        self.assertGreater(ts, 0)
        # Roundtrip is the canonical correctness check.
        self.assertEqual(self.to_str(ts), '2026-04-01')

    def test_roundtrip(self):
        ts = self.to_unix("2026-04-01")
        self.assertEqual(self.to_str(ts), "2026-04-01")

    def test_flexible_iso(self):
        self.assertEqual(self.flexible("2026-04-15"), self.to_unix("2026-04-15"))

    def test_flexible_dmy(self):
        self.assertEqual(self.flexible("15/04/2026"), self.to_unix("2026-04-15"))

    def test_flexible_compact(self):
        self.assertEqual(self.flexible("20260415"), self.to_unix("2026-04-15"))

    def test_invalid_raises(self):
        with self.assertRaises(ValueError):
            self.flexible("not-a-date")


# ===========================================================================
# Entry point
# ===========================================================================
if __name__ == "__main__":
    unittest.main(verbosity=2)
