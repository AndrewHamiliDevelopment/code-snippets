/**
 * Data quality checks — required fields and numeric range validation.
 * Python equivalent: python/17_data_quality_checks.py
 * Uses: pure JavaScript — no npm install needed.
 */

require('./load-env');

function checkRequiredFields(rows, requiredFields) {
  const issues = [];
  rows.forEach((row, i) => {
    for (const field of requiredFields) {
      const value = row[field];
      if (value === undefined || value === null || value === '') {
        issues.push(`Row ${i + 1}: missing field '${field}'`);
      }
    }
  });
  return issues;
}

function checkNonNegative(rows, field) {
  const issues = [];
  rows.forEach((row, i) => {
    const value = parseFloat(row[field]);
    if (isNaN(value)) {
      issues.push(`Row ${i + 1}: ${field} is not numeric (${row[field]})`);
    } else if (value < 0) {
      issues.push(`Row ${i + 1}: ${field} is negative (${row[field]})`);
    }
  });
  return issues;
}

module.exports = { checkRequiredFields, checkNonNegative };

// --- run ---
if (require.main === module) {
  const sample = [{ name: 'John', amount: 10 }, { name: '', amount: -5 }];
  console.log(checkRequiredFields(sample, ['name', 'amount']));
  console.log(checkNonNegative(sample, 'amount'));
}
