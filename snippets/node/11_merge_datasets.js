/**
 * Join two arrays of objects by a key (inner join).
 * Python equivalent: python/11_merge_datasets.py
 * Uses: pure JavaScript — no npm install needed.
 */

require('./load-env');

/**
 * Returns only rows where leftKey matches rightKey (inner join).
 * Merged row is { ...leftRow, ...rightRow }.
 */
function innerJoin(leftRows, rightRows, leftKey, rightKey) {
  const rightIndex = new Map(
    rightRows
      .filter(row => rightKey in row)
      .map(row => [row[rightKey], row])
  );

  return leftRows
    .filter(row => rightIndex.has(row[leftKey]))
    .map(row => ({ ...row, ...rightIndex.get(row[leftKey]) }));
}

module.exports = { innerJoin };

// --- run ---
if (require.main === module) {
  const customers = [{ customer_id: 1, name: 'John' }, { customer_id: 2, name: 'Ana' }];
  const balances  = [{ id: 1, balance: 100.5 }];
  console.log(innerJoin(customers, balances, 'customer_id', 'id'));
}
