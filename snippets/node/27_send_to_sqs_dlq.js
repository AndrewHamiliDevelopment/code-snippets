/**
 * Send rejected records to the SQS Dead Letter Queue (DLQ).
 * Python equivalent: python/27_send_to_sqs_dlq.py
 *
 * Requires: npm install @aws-sdk/client-sqs
 */

require('./load-env');

const { SQSClient, SendMessageCommand } = require('@aws-sdk/client-sqs');

const REGION = process.env.AWS_DEFAULT_REGION || 'ap-southeast-1';
const ENDPOINT = process.env.AWS_ENDPOINT_URL;
const DLQ_URL = process.env.SQS_DLQ_URL;

const sqs = new SQSClient({
  region: REGION,
  ...(ENDPOINT ? { endpoint: ENDPOINT } : {}),
});

/**
 * Send a single rejected record to the DLQ.
 * Attaches source tag and rejection reason as message attributes.
 */
async function sendToDlq(queueUrl, record, reason, source) {
  const message = { source, rejection_reason: reason, record };

  await sqs.send(new SendMessageCommand({
    QueueUrl:          queueUrl,
    MessageBody:       JSON.stringify(message),
    MessageAttributes: {
      source: { StringValue: source, DataType: 'String' },
      reason: { StringValue: reason, DataType: 'String' },
    },
  }));
}

/**
 * Send all rejected records to the DLQ.
 * Returns the count of messages sent.
 */
async function sendBatchToDlq(queueUrl, rejectedRecords, source) {
  for (const record of rejectedRecords) {
    const reasons   = record.rejectionReasons || ['Unknown rejection'];
    const reasonStr = Array.isArray(reasons) ? reasons.join('; ') : String(reasons);
    await sendToDlq(queueUrl, record, reasonStr, source);
  }
  return rejectedRecords.length;
}

// --- run ---
async function main() {
  if (!DLQ_URL) {
    throw new Error('Missing SQS_DLQ_URL environment variable.');
  }

  const rejected = [{
    FA_No: 'FA-999',
    Amount: '500.00',
    rejectionReasons: ['FA_No not found in FA-MSISDN lookup: FA-999'],
  }];

  const source = process.env.SOURCE || 'aeris';
  const count = await sendBatchToDlq(DLQ_URL, rejected, source);
  console.log(`Sent ${count} record(s) to DLQ.`);
}

main().catch(console.error);
