/**
 * Write a text file, creating parent directories if needed.
 * Python equivalent: python/03_write_text_file.py
 * Uses: built-in 'fs' and 'path' modules.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');

function writeTextFile(filePath, content, encoding = 'utf8') {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, content, { encoding });
}

// --- run ---
writeTextFile('output/logs/etl_status.txt', 'ETL output generated successfully.');
console.log('Wrote output/logs/etl_status.txt');
