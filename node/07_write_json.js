/**
 * Serialize a value to JSON and write it to a file.
 * Python equivalent: python/07_write_json.py
 * Uses: built-in 'fs' and 'path' modules.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');

function writeJson(filePath, payload, indent = 2) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(payload, null, indent), 'utf8');
}

// --- run ---
const result = { job: 'customer_etl', status: 'ok', rows_processed: 2 };
writeJson('output/meta/job_result.json', result);
console.log('Wrote output/meta/job_result.json');
