/**
 * Normalize / transform raw records into a clean shape.
 * Python equivalent: python/09_transform_records.py
 * Uses: pure JavaScript — no npm install needed.
 */

require('./load-env');

function normalizeCustomerRecord(row) {
  const name = (row.Name || '').trim();
  return {
    name: name.charAt(0).toUpperCase() + name.slice(1).toLowerCase(), // title case (single word)
    address: (row.Address || '').trim(),
    age: parseInt(row.Age || '0', 10) || 0,
    loaded_at: new Date().toISOString().slice(0, 19), // "2026-04-29T08:00:00"
  };
}

function transformRecords(rows) {
  return rows.map(normalizeCustomerRecord);
}

module.exports = { normalizeCustomerRecord, transformRecords };

// --- run ---
if (require.main === module) {
  const sample = [{ Name: 'john', Address: ' Pasig ', Age: '21' }];
  console.log(transformRecords(sample));
}
