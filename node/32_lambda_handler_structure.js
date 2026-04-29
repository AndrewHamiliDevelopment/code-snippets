/**
 * Standard AWS Lambda handler structure for IoTA ETL Lambdas.
 * Python equivalent: python/32_lambda_handler_structure.py
 * Uses: pure JavaScript — no npm install needed for the structure itself.
 *
 * All IoTA ETL Lambdas follow this skeleton:
 *   1. Read input from Step Function event
 *   2. Load config from S3
 *   3. Process records
 *   4. Return output for the next Step Function state
 */

require('./load-env');

// These would be required at the top of a real Lambda file.
// const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');

const SOURCE       = process.env.SOURCE        || 'iota';        // e.g. iota / aeris / m360
const CONFIG_BUCKET= process.env.S3_CONFIG_BUCKET || 'iota-config-bucket';
const RAW_BUCKET   = process.env.S3_RAW_BUCKET    || 'iota-raw-landing-bucket';
const DROP_BUCKET  = process.env.S3_DROPZONE_BUCKET || 'iota-billing-dropzone';

/**
 * Lambda handler — entry point invoked by AWS Lambda or Step Functions.
 *
 * @param {Object} event   - Step Function input object
 * @param {Object} context - Lambda runtime context (requestId, log groups, etc.)
 */
exports.handler = async (event, context) => {
  console.log(JSON.stringify({ phase: 'START', requestId: context.awsRequestId, event }));

  const source      = event.source      || SOURCE;
  const s3Key       = event.s3Key       || event.key;
  const billingMonth= event.billingMonth || new Date().toISOString().slice(0, 7).replace('-', '');

  try {
    // ── Step 1: Load config ──────────────────────────────────────────────────
    // const config = await loadAllConfigs(source);

    // ── Step 2: Read raw file from S3 ────────────────────────────────────────
    // const rawContent = await readS3Text(RAW_BUCKET, s3Key);

    // ── Step 3: Parse, validate, transform ───────────────────────────────────
    // const records       = parseRawContent(rawContent, config.format);
    // const { valid, rejected } = validateBatch(records, config.faMsisdn);
    // const d4Payload     = buildD4Payload(valid, config.fieldMapping, config.chargeCodeMap, config.faMsisdn);

    // ── Step 4: Write D4 payload to Billing Drop Zone ────────────────────────
    // const outputKey = `${source}/${billingMonth}/${s3Key.split('/').pop()}.json`;
    // await writeS3Json(DROP_BUCKET, outputKey, d4Payload);

    const result = {
      status:       'SUCCESS',
      source,
      billingMonth,
      recordsIn:    100,   // replace with records.length
      recordsValid: 98,    // replace with valid.length
      rejected:     2,     // replace with rejected.length
      outputKey:    `${source}/${billingMonth}/example.json`,
    };

    console.log(JSON.stringify({ phase: 'COMPLETE', ...result }));
    return result;

  } catch (err) {
    console.error(JSON.stringify({ phase: 'ERROR', message: err.message, stack: err.stack }));
    throw err; // Step Functions marks this execution as FAILED
  }
};

// --- local test ---
if (require.main === module) {
  const fakeContext = { awsRequestId: 'local-test' };
  exports.handler({ source: 'aeris', s3Key: 'aeris/raw/sample.csv', billingMonth: '202604' }, fakeContext)
    .then(r => console.log('Result:', r))
    .catch(console.error);
}
