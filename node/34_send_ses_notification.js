/**
 * Send email notifications via AWS SES.
 * Python equivalent: python/34_send_ses_notification.py
 *
 * Requires: npm install @aws-sdk/client-ses
 *
 * Used by the ETL Lambdas to notify the operations team at three stages:
 *   1. ETL started
 *   2. ETL completed (records processed summary)
 *   3. Billing load completed
 */

require('./load-env');

const { SESClient, SendEmailCommand } = require('@aws-sdk/client-ses');

const REGION = process.env.AWS_DEFAULT_REGION || 'ap-southeast-1';
const ENDPOINT = process.env.AWS_ENDPOINT_URL;

const ses        = new SESClient({ region: REGION, ...(ENDPOINT ? { endpoint: ENDPOINT } : {}) });
const SENDER     = process.env.SES_SENDER || 'etl-alerts@globe.com.ph';
const RECIPIENTS = (process.env.NOTIFY_EMAILS || 'ops-team@globe.com.ph').split(',');

async function sendEmail(subject, body) {
  await ses.send(new SendEmailCommand({
    Source:      SENDER,
    Destination: { ToAddresses: RECIPIENTS },
    Message: {
      Subject: { Data: subject, Charset: 'UTF-8' },
      Body:    { Text: { Data: body, Charset: 'UTF-8' } },
    },
  }));
}

/** Notify that an ETL run has started. */
async function notifyEtlStart(source, billingMonth, triggerType = 'EventBridge') {
  const subject = `[IoTA ETL] ${source.toUpperCase()} ETL Started — ${billingMonth}`;
  const body    = [
    `The ${source.toUpperCase()} ETL run for billing month ${billingMonth} has started.`,
    `Trigger type : ${triggerType}`,
    `Started at   : ${new Date().toISOString()} UTC`,
  ].join('\n');
  await sendEmail(subject, body);
}

/** Notify ETL completion with processing summary. */
async function notifyEtlComplete(source, billingMonth, stats) {
  const { recordsIn, recordsValid, recordsRejected } = stats;
  const subject = `[IoTA ETL] ${source.toUpperCase()} ETL Completed — ${billingMonth}`;
  const body    = [
    `The ${source.toUpperCase()} ETL run for billing month ${billingMonth} has completed.`,
    '',
    `Records received : ${recordsIn}`,
    `Records valid    : ${recordsValid}`,
    `Records rejected : ${recordsRejected}`,
    '',
    `Completed at : ${new Date().toISOString()} UTC`,
    recordsRejected > 0
      ? `\nReview the SQS DLQ for rejected records.`
      : '',
  ].join('\n');
  await sendEmail(subject, body);
}

/** Notify that charges have been loaded into MyBSS. */
async function notifyLoadComplete(source, billingMonth, chargesLoaded, chargesFailed) {
  const subject = `[IoTA ETL] ${source.toUpperCase()} Billing Load Completed — ${billingMonth}`;
  const body    = [
    `Billing load for ${source.toUpperCase()} (${billingMonth}) has completed.`,
    '',
    `Charges loaded : ${chargesLoaded}`,
    `Charges failed : ${chargesFailed}`,
    '',
    `Timestamp : ${new Date().toISOString()} UTC`,
  ].join('\n');
  await sendEmail(subject, body);
}

// --- run ---
async function main() {
  await notifyEtlStart('iota', '202604');
  await notifyEtlComplete('iota', '202604', { recordsIn: 150, recordsValid: 148, recordsRejected: 2 });
  await notifyLoadComplete('iota', '202604', 148, 0);
  console.log('Notifications sent.');
}

main().catch(console.error);
