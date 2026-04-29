/**
 * Config-driven CSV parsing using the fields declared in format.json.
 * Python equivalent: python/23_parse_csv_with_format_config.py
 * Uses: pure JavaScript — no npm install needed.
 *
 * Used when format.json says file_type = "CSV" (M360, RCS/RBM sources).
 */

require('./load-env');

/**
 * Parse a CSV string using the fields declared in format.json.
 * Only retains columns listed in config.fields; extra columns are ignored.
 *
 * @param {string} rawContent  - full CSV text
 * @param {Object} formatConfig - loaded from format.json
 * @returns {Object[]}
 */
function parseCsvWithConfig(rawContent, formatConfig) {
  const delimiter = formatConfig.delimiter || ',';
  const lines     = rawContent.trim().split('\n');
  const headers   = lines[0].split(delimiter).map(h => h.trim());
  const declared  = formatConfig.fields || headers;

  return lines.slice(1).map(line => {
    const values = line.split(delimiter).map(v => v.trim());
    const row = {};
    for (const field of declared) {
      const idx = headers.indexOf(field);
      row[field] = idx >= 0 ? (values[idx] ?? '') : '';
    }
    return row;
  });
}

// --- run ---
const sampleCsv = `FA_No,ChargeType,Amount,EffectiveDate
FA-001,DATA_CHARGE,500.00,2026-04-01
FA-002,SMS_CHARGE,150.00,2026-04-02
`;

const config = {
  file_type: 'CSV',
  delimiter: ',',
  encoding:  'utf-8',
  fields:    ['FA_No', 'ChargeType', 'Amount', 'EffectiveDate'],
};

module.exports = { parseCsvWithConfig };

if (require.main === module) {
  const records = parseCsvWithConfig(sampleCsv, config);
  records.forEach(r => console.log(r));
}
