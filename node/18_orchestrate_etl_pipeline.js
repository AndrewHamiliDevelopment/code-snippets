/**
 * End-to-end mini ETL pipeline: extract CSV → transform → write JSON.
 * Python equivalent: python/18_orchestrate_etl_pipeline.py
 * Uses: built-in 'fs' and 'path' modules.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');

function extractCsv(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  const lines   = content.trim().split('\n');
  const headers = lines[0].split(',').map(h => h.trim());

  return lines.slice(1).map(line => {
    const values = line.split(',').map(v => v.trim());
    const row = {};
    headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
    return row;
  });
}

function transform(rows) {
  return rows.map(row => {
    const name = (row.Name || '').trim();
    return {
      name:    name.charAt(0).toUpperCase() + name.slice(1).toLowerCase(),
      address: (row.Address || '').trim(),
      age:     parseInt(row.Age || '0', 10) || 0,
    };
  });
}

function loadJson(filePath, payload) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf8');
}

function run() {
  const sourceRows  = extractCsv('dump/a.csv');
  const cleanedRows = transform(sourceRows);
  loadJson('output/final/customers.json', cleanedRows);
  console.log(`Pipeline complete. Rows: ${cleanedRows.length}`);
}

run();
