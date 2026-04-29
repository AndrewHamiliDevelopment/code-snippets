/**
 * Validate a charge record against the five rules in the solution design.
 * Python equivalent: python/26_validate_charge_record.py
 * Uses: pure JavaScript — no npm install needed.
 *
 * Rules:
 *  1. Required fields present
 *  2. Amount is positive (PHP)
 *  3. FA_No exists in the FA-MSISDN lookup
 *  4. EffectiveDate is in YYYY-MM-DD format
 *  5. No duplicate references in this batch
 */

require('./load-env');

const REQUIRED_FIELDS = ['FA_No', 'ChargeType', 'Amount', 'EffectiveDate'];
const DATE_REGEX      = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validate one record. Returns an array of rejection reasons (empty = valid).
 * @param {Object}  record
 * @param {Object}  faMsisdnLookup   - { "FA-001": "09171234567", ... }
 * @param {Set}     seenReferences   - mutated in-place for duplicate detection
 */
function validateRecord(record, faMsisdnLookup, seenReferences) {
  const reasons = [];

  // 1. Required fields
  for (const field of REQUIRED_FIELDS) {
    if (!record[field] || String(record[field]).trim() === '') {
      reasons.push(`Missing required field: ${field}`);
    }
  }

  // 2. Positive amount
  const amount = parseFloat(record.Amount);
  if (isNaN(amount)) {
    reasons.push(`Amount is not a valid number: ${record.Amount}`);
  } else if (amount <= 0) {
    reasons.push(`Amount must be positive, got: ${amount}`);
  }

  // 3. FA number exists in lookup
  const faNo = (record.FA_No || '').trim();
  if (faNo && !(faNo in faMsisdnLookup)) {
    reasons.push(`FA_No not found in FA-MSISDN lookup: ${faNo}`);
  }

  // 4. Date format
  const dateStr = (record.EffectiveDate || '').trim();
  if (dateStr && !DATE_REGEX.test(dateStr)) {
    reasons.push(`EffectiveDate not in YYYY-MM-DD format: ${dateStr}`);
  }

  // 5. Duplicate composite key
  const refKey = `${faNo}|${record.ChargeType || ''}|${dateStr}`;
  if (seenReferences.has(refKey)) {
    reasons.push(`Duplicate record reference: ${refKey}`);
  } else {
    seenReferences.add(refKey);
  }

  return reasons;
}

/**
 * Validate all records. Returns { valid: [...], rejected: [...] }.
 * Each rejected record has a rejectionReasons array attached.
 */
function validateBatch(records, faMsisdnLookup) {
  const valid    = [];
  const rejected = [];
  const seen     = new Set();

  for (const record of records) {
    const reasons = validateRecord(record, faMsisdnLookup, seen);
    if (reasons.length) {
      rejected.push({ ...record, rejectionReasons: reasons });
    } else {
      valid.push(record);
    }
  }

  return { valid, rejected };
}

// --- run ---
const faLookup = { 'FA-001': '09171234567', 'FA-002': '09181234567' };

const batch = [
  { FA_No: 'FA-001', ChargeType: 'DATA_CHARGE', Amount: '500.00', EffectiveDate: '2026-04-01' },
  { FA_No: 'FA-999', ChargeType: 'SMS_CHARGE',  Amount: '150.00', EffectiveDate: '2026-04-02' }, // bad FA
  { FA_No: 'FA-002', ChargeType: 'SMS_CHARGE',  Amount: '-50',    EffectiveDate: '2026-04-02' }, // negative
  { FA_No: 'FA-001', ChargeType: 'DATA_CHARGE', Amount: '500.00', EffectiveDate: '2026-04-01' }, // duplicate
];

module.exports = { validateRecord, validateBatch };

if (require.main === module) {
  const { valid, rejected } = validateBatch(batch, faLookup);
  console.log(`Valid: ${valid.length}, Rejected: ${rejected.length}`);
  rejected.forEach(r => console.log(r));
}
