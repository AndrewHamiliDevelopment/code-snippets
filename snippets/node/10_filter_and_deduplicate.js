/**
 * Filter invalid rows and remove duplicates.
 * Python equivalent: python/10_filter_and_deduplicate.py
 * Uses: pure JavaScript — no npm install needed.
 */

require('./load-env');

function filterValidAge(rows, minAge = 18) {
  return rows.filter(row => parseInt(row.age, 10) >= minAge);
}

/**
 * Remove duplicate rows based on a single key field.
 * Keeps the first occurrence of each unique value.
 */
function deduplicateByKey(rows, key) {
  const seen = new Set();
  return rows.filter(row => {
    const value = row[key];
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  });
}

// --- run ---
const sample = [
  { name: 'John', age: 21 },
  { name: 'John', age: 21 },
  { name: 'Ana',  age: 16 },
];
module.exports = { filterValidAge, deduplicateByKey };

if (require.main === module) {
  console.log(deduplicateByKey(filterValidAge(sample), 'name'));
}
