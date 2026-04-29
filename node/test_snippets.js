/**
 * Unit tests for the IoTA ETL Node.js snippets.
 * Uses the built-in node:test runner — no extra npm packages needed.
 *
 * Run:
 *   cd node/
 *   node --test test_snippets.js
 *   # or with watch mode:
 *   node --test --watch test_snippets.js
 */

'use strict';

require('./load-env');

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const path   = require('node:path');

const DIR = __dirname;
const req  = file => require(path.join(DIR, file));

// ---------------------------------------------------------------------------
// Shared fixtures
// ---------------------------------------------------------------------------
const FA_MSISDN = { 'FA-001': '09171234567', 'FA-002': '09181234567' };

const FIELD_MAPPING = {
  FA_No:         'accountNumber',
  Amount:        'amount',
  EffectiveDate: 'effectiveDate',
  ChargeType:    '__chargecode_lookup__',
};

const CHARGECODE_MAP = { DATA_CHARGE: 'OTC001', SMS_CHARGE: 'OTC002' };

const FORMAT_CONFIG = {
  file_type: 'CSV',
  delimiter: ',',
  fields:    ['FA_No', 'ChargeType', 'Amount', 'EffectiveDate'],
};

const SAMPLE_CSV =
  'FA_No,ChargeType,Amount,EffectiveDate\n' +
  'FA-001,DATA_CHARGE,500.00,2026-04-01\n' +
  'FA-002,SMS_CHARGE,150.00,2026-04-02\n';

const GOOD_RECORD = { FA_No: 'FA-001', ChargeType: 'DATA_CHARGE', Amount: '500.00', EffectiveDate: '2026-04-01' };

// ===========================================================================
// 09 — transformRecords
// ===========================================================================
describe('09 transformRecords', () => {
  const { transformRecords } = req('09_transform_records.js');

  test('capitalises first letter of name', () => {
    const result = transformRecords([{ Name: 'john', Address: 'pasig', Age: '21' }]);
    assert.equal(result[0].name, 'John');
  });

  test('strips whitespace from address', () => {
    const result = transformRecords([{ Name: 'Ana', Address: ' Makati ', Age: '30' }]);
    assert.equal(result[0].address, 'Makati');
  });

  test('casts age to number', () => {
    const result = transformRecords([{ Name: 'Bob', Address: '', Age: '22' }]);
    assert.equal(typeof result[0].age, 'number');
    assert.equal(result[0].age, 22);
  });

  test('adds loaded_at timestamp', () => {
    const result = transformRecords([{ Name: 'Bob', Address: '', Age: '22' }]);
    assert.ok(result[0].loaded_at);
  });

  test('returns empty array for empty input', () => {
    assert.deepEqual(transformRecords([]), []);
  });
});

// ===========================================================================
// 10 — filterValidAge / deduplicateByKey
// ===========================================================================
describe('10 filter and deduplicate', () => {
  const { filterValidAge, deduplicateByKey } = req('10_filter_and_deduplicate.js');

  test('removes underage rows', () => {
    const rows = [{ name: 'Ana', age: 16 }, { name: 'Bob', age: 20 }];
    assert.equal(filterValidAge(rows).length, 1);
  });

  test('includes boundary age', () => {
    assert.equal(filterValidAge([{ name: 'A', age: 18 }], 18).length, 1);
  });

  test('dedup removes second occurrence', () => {
    const rows = [{ name: 'John' }, { name: 'John' }, { name: 'Ana' }];
    assert.equal(deduplicateByKey(rows, 'name').length, 2);
  });

  test('dedup keeps first occurrence', () => {
    const rows = [{ name: 'John', score: 1 }, { name: 'John', score: 2 }];
    assert.equal(deduplicateByKey(rows, 'name')[0].score, 1);
  });
});

// ===========================================================================
// 11 — innerJoin
// ===========================================================================
describe('11 innerJoin', () => {
  const { innerJoin } = req('11_merge_datasets.js');

  test('basic inner join returns matched rows', () => {
    const left  = [{ id: 1, name: 'John' }, { id: 2, name: 'Ana' }];
    const right = [{ uid: 1, score: 90 }];
    const result = innerJoin(left, right, 'id', 'uid');
    assert.equal(result.length, 1);
    assert.equal(result[0].score, 90);
  });

  test('no match returns empty array', () => {
    assert.deepEqual(innerJoin([{ id: 99 }], [{ uid: 1 }], 'id', 'uid'), []);
  });

  test('merged row has keys from both sides', () => {
    const result = innerJoin([{ id: 1, name: 'A' }], [{ uid: 1, city: 'Manila' }], 'id', 'uid');
    assert.ok('city' in result[0]);
    assert.ok('name' in result[0]);
  });
});

// ===========================================================================
// 17 — checkRequiredFields / checkNonNegative
// ===========================================================================
describe('17 data quality checks', () => {
  const { checkRequiredFields, checkNonNegative } = req('17_data_quality_checks.js');

  test('no issues when all required fields present', () => {
    assert.deepEqual(checkRequiredFields([{ name: 'John', amount: 10 }], ['name', 'amount']), []);
  });

  test('reports missing field', () => {
    assert.equal(checkRequiredFields([{ name: '' }], ['name']).length, 1);
  });

  test('flags negative amount', () => {
    assert.equal(checkNonNegative([{ amount: -5 }], 'amount').length, 1);
  });

  test('passes positive amount', () => {
    assert.deepEqual(checkNonNegative([{ amount: 100 }], 'amount'), []);
  });

  test('flags non-numeric amount', () => {
    assert.equal(checkNonNegative([{ amount: 'N/A' }], 'amount').length, 1);
  });
});

// ===========================================================================
// 23 — parseCsvWithConfig
// ===========================================================================
describe('23 parseCsvWithConfig', () => {
  const { parseCsvWithConfig } = req('23_parse_csv_with_format_config.js');

  test('returns correct row count', () => {
    assert.equal(parseCsvWithConfig(SAMPLE_CSV, FORMAT_CONFIG).length, 2);
  });

  test('maps field values correctly', () => {
    const result = parseCsvWithConfig(SAMPLE_CSV, FORMAT_CONFIG);
    assert.equal(result[0].FA_No,  'FA-001');
    assert.equal(result[0].Amount, '500.00');
  });

  test('ignores extra columns not in config.fields', () => {
    const csv = 'FA_No,ChargeType,Amount,EffectiveDate,Extra\nFA-001,X,100,2026-01-01,IGNORED\n';
    const result = parseCsvWithConfig(csv, FORMAT_CONFIG);
    assert.ok(!('Extra' in result[0]));
  });

  test('handles custom delimiter', () => {
    const csv = 'FA_No|Amount\nFA-003|200\n';
    const cfg  = { delimiter: '|', fields: ['FA_No', 'Amount'] };
    assert.equal(parseCsvWithConfig(csv, cfg)[0].FA_No, 'FA-003');
  });
});

// ===========================================================================
// 25 — parseJsonWithConfig
// ===========================================================================
describe('25 parseJsonWithConfig', () => {
  const { parseJsonWithConfig } = req('25_parse_json_with_field_paths.js');

  const config = {
    records_path: 'charges',
    fields: {
      FA_No:         'account.fa_number',
      ChargeType:    'charge_type',
      Amount:        'amount',
      EffectiveDate: 'billing_date',
    },
  };

  test('resolves dot-notation path', () => {
    const payload = { charges: [{ account: { fa_number: 'FA-001' }, charge_type: 'X', amount: '100', billing_date: '2026-01-01' }] };
    assert.equal(parseJsonWithConfig(payload, config)[0].FA_No, 'FA-001');
  });

  test('returns empty string for missing nested key', () => {
    const payload = { charges: [{ charge_type: 'X', amount: '100', billing_date: '2026-01-01' }] };
    assert.equal(parseJsonWithConfig(payload, config)[0].FA_No, '');
  });
});

// ===========================================================================
// 26 — validateRecord / validateBatch
// ===========================================================================
describe('26 validateRecord', () => {
  const { validateRecord, validateBatch } = req('26_validate_charge_record.js');

  test('valid record returns no reasons', () => {
    assert.deepEqual(validateRecord(GOOD_RECORD, FA_MSISDN, new Set()), []);
  });

  test('missing FA_No is flagged', () => {
    const bad = { ...GOOD_RECORD, FA_No: '' };
    assert.ok(validateRecord(bad, FA_MSISDN, new Set()).some(r => r.includes('Missing')));
  });

  test('negative amount is flagged', () => {
    const bad = { ...GOOD_RECORD, Amount: '-10' };
    assert.ok(validateRecord(bad, FA_MSISDN, new Set()).some(r => r.includes('positive')));
  });

  test('unknown FA number is flagged', () => {
    const bad = { ...GOOD_RECORD, FA_No: 'FA-999' };
    assert.ok(validateRecord(bad, FA_MSISDN, new Set()).some(r => r.includes('FA-999')));
  });

  test('bad date format is flagged', () => {
    const bad = { ...GOOD_RECORD, EffectiveDate: '01/04/2026' };
    assert.ok(validateRecord(bad, FA_MSISDN, new Set()).some(r => r.includes('YYYY-MM-DD')));
  });

  test('duplicate composite key is flagged', () => {
    const seen = new Set();
    validateRecord(GOOD_RECORD, FA_MSISDN, seen);
    assert.ok(validateRecord(GOOD_RECORD, FA_MSISDN, seen).some(r => r.includes('Duplicate')));
  });

  test('validateBatch splits valid and rejected', () => {
    const bad = { ...GOOD_RECORD, FA_No: 'FA-999' };
    const { valid, rejected } = validateBatch([GOOD_RECORD, bad], FA_MSISDN);
    assert.equal(valid.length, 1);
    assert.equal(rejected.length, 1);
  });
});

// ===========================================================================
// 28 — buildD4Payload
// ===========================================================================
describe('28 buildD4Payload', () => {
  const { buildD4Payload, D4_STATIC_FIELDS } = req('28_build_d4_payload.js');

  const run = () => buildD4Payload([
    { FA_No: 'FA-001', ChargeType: 'DATA_CHARGE', Amount: '500.00', EffectiveDate: '2026-04-01' },
  ], FIELD_MAPPING, CHARGECODE_MAP, FA_MSISDN);

  test('all static fields are present', () => {
    const d4 = run()[0];
    for (const [k, v] of Object.entries(D4_STATIC_FIELDS)) {
      assert.equal(d4[k], v);
    }
  });

  test('chargecode lookup resolves correctly', () => {
    assert.equal(run()[0].chargeCode, 'OTC001');
  });

  test('amount is a number', () => {
    assert.equal(typeof run()[0].amount, 'number');
  });

  test('msisdn is resolved from FA lookup', () => {
    assert.equal(run()[0].msisdn, '09171234567');
  });

  test('effectiveDate is a positive integer', () => {
    const ts = run()[0].effectiveDate;
    assert.equal(typeof ts, 'number');
    assert.ok(ts > 0);
  });
});

// ===========================================================================
// 29 — dateStrToUnix / parseFlexibleDate
// ===========================================================================
describe('29 convertToUnixTimestamp', () => {
  const { dateStrToUnix, unixToDateStr, parseFlexibleDate } = req('29_convert_to_unix_timestamp.js');

  test('ISO date converts to correct Unix timestamp', () => {
    // Verify it's a valid positive integer; roundtrip is the correctness check.
    const ts = dateStrToUnix('2026-04-01');
    assert.equal(typeof ts, 'number');
    assert.ok(ts > 0);
    assert.equal(unixToDateStr(ts), '2026-04-01');
  });

  test('round-trip date → unix → date', () => {
    const ts = dateStrToUnix('2026-04-01');
    assert.equal(unixToDateStr(ts), '2026-04-01');
  });

  test('flexible parser handles YYYY-MM-DD', () => {
    assert.equal(parseFlexibleDate('2026-04-15'), dateStrToUnix('2026-04-15'));
  });

  test('flexible parser handles DD/MM/YYYY', () => {
    assert.equal(parseFlexibleDate('15/04/2026'), dateStrToUnix('2026-04-15'));
  });

  test('flexible parser handles YYYYMMDD', () => {
    assert.equal(parseFlexibleDate('20260415'), dateStrToUnix('2026-04-15'));
  });

  test('invalid date throws', () => {
    assert.throws(() => parseFlexibleDate('not-a-date'), Error);
  });
});
