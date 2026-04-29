/**
 * Write an array of objects to a CSV file with a header row.
 * Python equivalent: python/05_write_csv.py
 * Uses: built-in 'fs' and 'path' modules.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');

/**
 * @param {string} filePath
 * @param {Object[]} rows
 * @param {string[]} fieldnames - column order for the header
 */
function writeCsv(filePath, rows, fieldnames) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });

  const header = fieldnames.join(',');
  const body = rows.map(row =>
    fieldnames.map(f => String(row[f] ?? '')).join(',')
  );

  fs.writeFileSync(filePath, [header, ...body].join('\n') + '\n', 'utf8');
}

// --- run ---
const sampleRows = [
  { name: 'John',   city: 'Pasig',       age: 21 },
  { name: 'Andrea', city: 'Mandaluyong', age: 22 },
];
writeCsv('output/clean/customers.csv', sampleRows, ['name', 'city', 'age']);
console.log('Wrote output/clean/customers.csv');
