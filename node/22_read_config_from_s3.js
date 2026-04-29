/**
 * Read all four project config files from the S3 Config Bucket.
 * Python equivalent: python/22_read_config_from_s3.py
 *
 * Requires: npm install @aws-sdk/client-s3
 */

require('./load-env');

const { S3Client, GetObjectCommand } = require('@aws-sdk/client-s3');

const REGION = process.env.AWS_DEFAULT_REGION || 'ap-southeast-1';
const ENDPOINT = process.env.AWS_ENDPOINT_URL;
const CONFIG_BUCKET = process.env.S3_CONFIG_BUCKET || 'iota-config-bucket';

const s3 = new S3Client({
  region: REGION,
  ...(ENDPOINT ? { endpoint: ENDPOINT, forcePathStyle: true } : {}),
});

async function streamToString(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks).toString('utf8');
}

async function getS3Json(key) {
  const { Body } = await s3.send(new GetObjectCommand({ Bucket: CONFIG_BUCKET, Key: key }));
  return JSON.parse(await streamToString(Body));
}

async function getS3JsonOptional(key, defaultValue = {}) {
  try {
    return await getS3Json(key);
  } catch (err) {
    if (err && (err.Code === 'NoSuchKey' || err.name === 'NoSuchKey')) {
      console.warn(`Optional config not found: ${key}. Using default value.`);
      return defaultValue;
    }
    throw err;
  }
}

/**
 * format.json — file type, delimiter, encoding, field list.
 * Example: { "file_type": "CSV", "delimiter": ",", "fields": ["FA_No", ...] }
 */
async function loadFormatConfig(source) {
  return getS3Json(`config/${source}/format.json`);
}

/**
 * field-mapping.json — source field → D4 field.
 * Example: { "FA_No": "accountNumber", "Amount": "amount" }
 */
async function loadFieldMapping(source) {
  return getS3Json(`config/${source}/field-mapping.json`);
}

/**
 * chargecode-map.json — source charge type → MyBSS ChargeCode.
 * Example: { "DATA_CHARGE": "OTC001" }
 */
async function loadChargeCodeMap(source) {
  return getS3JsonOptional(`config/${source}/chargecode-map.json`, {});
}

/**
 * fa-msisdn.json — Financial Account → MSISDN.
 * Example: { "FA-001": "09171234567" }
 */
async function loadFaMsisdnLookup(source) {
  return getS3JsonOptional(`config/${source}/fa-msisdn.json`, {});
}

/** Load all four configs in one call. */
async function loadAllConfigs(source) {
  const [format, fieldMapping, chargeCodeMap, faMsisdn] = await Promise.all([
    loadFormatConfig(source),
    loadFieldMapping(source),
    loadChargeCodeMap(source),
    loadFaMsisdnLookup(source),
  ]);
  return { format, fieldMapping, chargeCodeMap, faMsisdn };
}

async function main() {
  const source = process.env.CONFIG_SOURCE || 'aeris';
  const configs = await loadAllConfigs(source);
  for (const [name, data] of Object.entries(configs)) {
    console.log(`--- ${name} ---`);
    console.log(JSON.stringify(data, null, 2));
  }
}

main().catch(console.error);
