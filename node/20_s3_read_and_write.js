/**
 * S3 Read and Write Operations.
 * Python equivalent: python/20_s3_read_and_write.py
 *
 * Requires: npm install @aws-sdk/client-s3
 * AWS SDK v3 is the current standard for Node.js Lambda functions.
 */

require('./load-env');

const { S3Client, GetObjectCommand, PutObjectCommand } = require('@aws-sdk/client-s3');

const REGION = process.env.AWS_DEFAULT_REGION || 'ap-southeast-1';
const ENDPOINT = process.env.AWS_ENDPOINT_URL;
const CONFIG_BUCKET = process.env.S3_CONFIG_BUCKET || 'iota-config-bucket';
const DROPZONE_BUCKET = process.env.S3_DROPZONE_BUCKET || 'iota-billing-dropzone';
const CONFIG_SOURCE = process.env.CONFIG_SOURCE || 'aeris';

const s3 = new S3Client({
  region: REGION,
  ...(ENDPOINT ? { endpoint: ENDPOINT, forcePathStyle: true } : {}),
});

// ── Helpers ──────────────────────────────────────────────────────────────────

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk));
  return Buffer.concat(chunks);
}

// ── Read ─────────────────────────────────────────────────────────────────────

async function readS3Bytes(bucket, key) {
  const { Body } = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
  return streamToBuffer(Body);
}

async function readS3Text(bucket, key, encoding = 'utf8') {
  const buf = await readS3Bytes(bucket, key);
  return buf.toString(encoding);
}

async function readS3Json(bucket, key) {
  const text = await readS3Text(bucket, key);
  return JSON.parse(text);
}

// ── Write ────────────────────────────────────────────────────────────────────

async function writeS3Json(bucket, key, payload) {
  await s3.send(new PutObjectCommand({
    Bucket:      bucket,
    Key:         key,
    Body:        JSON.stringify(payload, null, 2),
    ContentType: 'application/json',
  }));
}

async function writeS3Text(bucket, key, content, encoding = 'utf8') {
  await s3.send(new PutObjectCommand({
    Bucket:      bucket,
    Key:         key,
    Body:        Buffer.from(content, encoding),
    ContentType: 'text/plain',
  }));
}

// ── Example ──────────────────────────────────────────────────────────────────

async function main() {
  // Load a format config the same way the Extract Lambda does.
  const config = await readS3Json(CONFIG_BUCKET, `config/${CONFIG_SOURCE}/format.json`);
  console.log(config);

  // Write a D4 payload the same way the Transform Lambda does.
  const d4 = [{ accountNumber: 'FA-001', chargeCode: 'OTC001', amount: 500.00 }];
  await writeS3Json(DROPZONE_BUCKET, `${CONFIG_SOURCE}/FA-001/202604.json`, d4);
  console.log('D4 payload written to drop zone.');
}

main().catch(console.error);
