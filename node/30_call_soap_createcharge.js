/**
 * Call the MyBSS CreateCharge SOAP API (WAROP-00209).
 * Python equivalent: python/30_call_soap_createcharge.py
 *
 * Requires: npm install axios
 * Uses SOAP 1.1 over HTTPS via a PrivateLink endpoint.
 */

require('./load-env');

const axios = require('axios');

const MYBSS_SOAP_URL  = 'https://mybss-api.private/soap/ChargeService';
const MYBSS_API_KEY   = process.env.MYBSS_API_KEY || 'REPLACE_ME';

/**
 * Build the SOAP 1.1 CreateCharge envelope for one D4 record.
 */
function buildSoapEnvelope(d4Record) {
  return `<?xml version="1.0" encoding="utf-8"?>
<soapenv:Envelope
    xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/"
    xmlns:chrg="http://mybss.globe.com.ph/ChargeService">
  <soapenv:Header>
    <chrg:ApiKey>${MYBSS_API_KEY}</chrg:ApiKey>
  </soapenv:Header>
  <soapenv:Body>
    <chrg:CreateCharge>
      <chrg:accountNumber>${d4Record.accountNumber}</chrg:accountNumber>
      <chrg:msisdn>${d4Record.msisdn}</chrg:msisdn>
      <chrg:chargeCode>${d4Record.chargeCode}</chrg:chargeCode>
      <chrg:amount>${d4Record.amount}</chrg:amount>
      <chrg:amountCurrency>${d4Record.amountCurrency}</chrg:amountCurrency>
      <chrg:chargeType>${d4Record.chargeType}</chrg:chargeType>
      <chrg:chargeOrigin>${d4Record.chargeOrigin}</chrg:chargeOrigin>
      <chrg:eventType>${d4Record.eventType}</chrg:eventType>
      <chrg:businessEntity>${d4Record.businessEntity}</chrg:businessEntity>
      <chrg:serviceReceiverType>${d4Record.serviceReceiverType}</chrg:serviceReceiverType>
      <chrg:effectiveDate>${d4Record.effectiveDate}</chrg:effectiveDate>
    </chrg:CreateCharge>
  </soapenv:Body>
</soapenv:Envelope>`;
}

/**
 * Extract the ChargeId from a SOAP response string.
 * Returns null if not found.
 */
function extractChargeId(xmlString) {
  const match = xmlString.match(/<(?:\w+:)?ChargeId>(.+?)<\/(?:\w+:)?ChargeId>/);
  return match ? match[1] : null;
}

/**
 * Send one D4 record to the CreateCharge SOAP endpoint.
 * Returns the ChargeId on success, throws on failure.
 */
async function callCreateCharge(d4Record) {
  const envelope  = buildSoapEnvelope(d4Record);
  const response  = await axios.post(MYBSS_SOAP_URL, envelope, {
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      'SOAPAction':   '"http://mybss.globe.com.ph/ChargeService/CreateCharge"',
    },
    timeout: 30_000,
  });

  if (response.status !== 200) {
    throw new Error(`SOAP call failed with HTTP ${response.status}`);
  }

  const chargeId = extractChargeId(response.data);
  if (!chargeId) throw new Error('CreateCharge response missing ChargeId');
  return chargeId;
}

// --- run ---
async function main() {
  const sampleD4 = {
    accountNumber:      'FA-001',
    msisdn:             '09171234567',
    chargeCode:         'OTC001',
    amount:             500.00,
    amountCurrency:     'PHP',
    chargeType:         'DBT',
    chargeOrigin:       'ML',
    eventType:          'OC',
    businessEntity:     0,
    serviceReceiverType:'B',
    effectiveDate:      1743465600,
  };

  const chargeId = await callCreateCharge(sampleD4);
  console.log(`Created charge: ${chargeId}`);
}

main().catch(console.error);
