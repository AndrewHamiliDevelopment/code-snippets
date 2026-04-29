/**
 * Config-driven JSON field extraction using dot-notation paths.
 * Python equivalent: python/25_parse_json_with_field_paths.py
 * Uses: pure JavaScript — no npm install needed.
 *
 * Used when format.json says file_type = "JSON" (M360 JSON, OGW JSON).
 */

require('./load-env');

/**
 * Traverse a nested object using a dot-separated key path.
 * e.g. getNested({ account: { fa_number: "FA-001" } }, "account.fa_number") → "FA-001"
 */
function getNested(obj, dottedPath) {
  const keys   = dottedPath.split('.');
  let current  = obj;
  for (const key of keys) {
    if (current === null || current === undefined || typeof current !== 'object') return '';
    current = current[key];
  }
  return current !== undefined && current !== null ? String(current).trim() : '';
}

/**
 * Extract records from a JSON payload using field paths from format.json.
 *
 * format.json example:
 * {
 *   "file_type": "JSON",
 *   "records_path": "charges",
 *   "fields": {
 *     "FA_No":         "account.fa_number",
 *     "ChargeType":    "charge_type",
 *     "Amount":        "amount",
 *     "EffectiveDate": "billing_date"
 *   }
 * }
 */
function parseJsonWithConfig(payload, formatConfig) {
  const recordsPath = formatConfig.records_path || '';
  const fieldPaths  = formatConfig.fields || {};

  let rawList;
  if (recordsPath && typeof payload === 'object' && !Array.isArray(payload)) {
    rawList = payload[recordsPath] || [];
  } else if (Array.isArray(payload)) {
    rawList = payload;
  } else {
    rawList = [payload];
  }

  return rawList.map(item => {
    const row = {};
    for (const [fieldName, path] of Object.entries(fieldPaths)) {
      row[fieldName] = getNested(item, path);
    }
    return row;
  });
}

// --- run ---
const samplePayload = {
  charges: [
    { account: { fa_number: 'FA-001' }, charge_type: 'DATA_CHARGE', amount: '500.00', billing_date: '2026-04-01' },
    { account: { fa_number: 'FA-002' }, charge_type: 'SMS_CHARGE',  amount: '150.00', billing_date: '2026-04-02' },
  ],
};

const config = {
  file_type:    'JSON',
  records_path: 'charges',
  fields: {
    FA_No:         'account.fa_number',
    ChargeType:    'charge_type',
    Amount:        'amount',
    EffectiveDate: 'billing_date',
  },
};

module.exports = { getNested, parseJsonWithConfig };

if (require.main === module) {
  parseJsonWithConfig(samplePayload, config).forEach(r => console.log(r));
}
