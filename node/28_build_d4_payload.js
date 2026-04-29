/**
 * Build the D4 Charges Payload — Transform to D4 phase.
 * Python equivalent: python/28_build_d4_payload.py
 * Uses: pure JavaScript — no npm install needed.
 *
 * Maps validated source records to the standard D4 schema using:
 *   - field-mapping.json  (source field → D4 field)
 *   - chargecode-map.json (source charge type → MyBSS ChargeCode)
 *   - fa-msisdn.json      (FA number → MSISDN)
 *
 * Static D4 fields:
 *   chargeType = DBT, chargeOrigin = ML, eventType = OC,
 *   businessEntity = 0, serviceReceiverType = B, amountCurrency = PHP
 */

require('./load-env');

const D4_STATIC_FIELDS = {
  chargeType:          'DBT',
  chargeOrigin:        'ML',
  eventType:           'OC',
  businessEntity:      0,
  serviceReceiverType: 'B',
  amountCurrency:      'PHP',
};

function dateToUnix(dateStr) {
  const formats = [
    // ISO: 2026-04-01 or 2026-04-01T00:00:00
    d => /^\d{4}-\d{2}-\d{2}(T.*)?$/.test(d) ? new Date(d + (d.includes('T') ? '' : 'T00:00:00Z')) : null,
    // d/m/Y: 01/04/2026
    d => { const [day, mon, yr] = d.split('/'); return new Date(`${yr}-${mon}-${day}T00:00:00Z`); },
  ];

  for (const fn of formats) {
    try {
      const dt = fn(dateStr);
      if (dt && !isNaN(dt.getTime())) return Math.floor(dt.getTime() / 1000);
    } catch { /* try next */ }
  }
  throw new Error(`Cannot parse effectiveDate: ${dateStr}`);
}

/**
 * Map one validated source record to the D4 schema.
 * @param {Object} sourceRecord
 * @param {Object} fieldMapping      - { sourceField: d4Field, ... }
 * @param {Object} chargeCodeMap     - { sourceChargeType: MyBSSChargeCode, ... }
 * @param {Object} faMsisdn          - { faNo: msisdn, ... }
 * @param {string} [sourceInvoiceRef]
 */
function mapRecordToD4(sourceRecord, fieldMapping, chargeCodeMap, faMsisdn, sourceInvoiceRef = '') {
  const d4 = {};

  for (const [sourceField, d4Field] of Object.entries(fieldMapping)) {
    const value = sourceRecord[sourceField] || '';

    if (d4Field === '__chargecode_lookup__') {
      d4.chargeCode = chargeCodeMap[value] || value;
    } else if (d4Field === 'amount') {
      d4.amount = parseFloat(value);
    } else if (d4Field === 'effectiveDate') {
      d4.effectiveDate = dateToUnix(value);
    } else if (d4Field === 'accountNumber') {
      d4.accountNumber = value;
      d4.msisdn        = faMsisdn[value] || '';
    } else {
      d4[d4Field] = value;
    }
  }

  if (sourceInvoiceRef) d4.sourceInvoiceRef = sourceInvoiceRef;
  Object.assign(d4, D4_STATIC_FIELDS);
  return d4;
}

function buildD4Payload(validatedRecords, fieldMapping, chargeCodeMap, faMsisdn) {
  return validatedRecords.map(r => mapRecordToD4(r, fieldMapping, chargeCodeMap, faMsisdn));
}

// --- run ---
const validated = [
  { FA_No: 'FA-001', ChargeType: 'DATA_CHARGE', Amount: '500.00', EffectiveDate: '2026-04-01' },
  { FA_No: 'FA-002', ChargeType: 'SMS_CHARGE',  Amount: '150.00', EffectiveDate: '2026-04-02' },
];

const fieldMappingCfg = {
  FA_No:         'accountNumber',
  Amount:        'amount',
  EffectiveDate: 'effectiveDate',
  ChargeType:    '__chargecode_lookup__',
};

const chargeCodeCfg = { DATA_CHARGE: 'OTC001', SMS_CHARGE: 'OTC002' };
const faMsisdnCfg   = { 'FA-001': '09171234567', 'FA-002': '09181234567' };

module.exports = { mapRecordToD4, buildD4Payload, D4_STATIC_FIELDS };

if (require.main === module) {
  console.log(JSON.stringify(buildD4Payload(validated, fieldMappingCfg, chargeCodeCfg, faMsisdnCfg), null, 2));
}
