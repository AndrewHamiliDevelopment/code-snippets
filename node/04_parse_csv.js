/**
 * Parse a CSV file into an array of objects using the header row as keys.
 * Python equivalent: python/04_parse_csv.py
 *
 * Pure Node.js — no npm package required.
 * For production use with complex CSVs (quoted fields, multiline values),
 * consider: npm install csv-parse
 */

require('./load-env');

const fs = require('fs');

/**
 * Naive CSV parser — handles simple CSVs with a header row.
 * Each data row becomes an object keyed by the header columns.
 * @param {string} filePath
 * @returns {Object[]}
 */
function parseCsv(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines = content.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());

  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim());
    const row = {};
    headers.forEach((header, i) => {
      row[header] = values[i] ?? '';
    });
    return row;
  });
}

// --- run ---
const records = parseCsv('dump/a.csv');
console.log(`Row count: ${records.length}`);
if (records.length) console.log(records[0]);
