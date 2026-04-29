/**
 * Parse a JSON file and return its contents.
 * Python equivalent: python/06_parse_json.py
 * Uses: built-in 'fs' module.
 */

require('./load-env');

const fs = require('fs');

function parseJson(filePath) {
  const content = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(content);
}

// --- run ---
const payload = parseJson('dump/a.json');
console.log(typeof payload);
console.log(payload);
