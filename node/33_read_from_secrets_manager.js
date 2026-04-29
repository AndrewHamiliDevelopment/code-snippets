/**
 * Retrieve credentials from AWS Secrets Manager.
 * Python equivalent: python/33_read_from_secrets_manager.py
 *
 * Requires: npm install @aws-sdk/client-secrets-manager
 *
 * Used by the Extract Lambda (SFTP credentials) and API Wrapper Lambda
 * (MyBSS API key).  Results are cached in a simple Map to avoid repeated
 * API calls within the same Lambda container lifetime.
 */

require('./load-env');

const { SecretsManagerClient, GetSecretValueCommand } = require('@aws-sdk/client-secrets-manager');

const REGION = process.env.AWS_DEFAULT_REGION || 'ap-southeast-1';
const ENDPOINT = process.env.AWS_ENDPOINT_URL;
const SFTP_SECRET_NAME = process.env.SECRET_SFTP || 'iota/sftp-credentials';
const MYBSS_SECRET_NAME = process.env.SECRET_MYBSS || 'iota/mybss-api-key';

const client = new SecretsManagerClient({
  region: REGION,
  ...(ENDPOINT ? { endpoint: ENDPOINT } : {}),
});

// In-process cache (warm Lambda container will reuse this).
const _cache = new Map();

/**
 * Fetch a secret by name. Returns a parsed JSON object if the secret is
 * JSON, otherwise returns the raw string value.
 *
 * @param {string} secretName - ARN or friendly name of the secret
 * @param {boolean} [useCache=true]
 */
async function getSecret(secretName, useCache = true) {
  if (useCache && _cache.has(secretName)) {
    return _cache.get(secretName);
  }

  const response = await client.send(new GetSecretValueCommand({ SecretId: secretName }));
  const raw      = response.SecretString || '';

  let value;
  try {
    value = JSON.parse(raw);
  } catch {
    value = raw;
  }

  if (useCache) _cache.set(secretName, value);
  return value;
}

/** Clear cached values (useful in tests or after secret rotation). */
function clearSecretCache() {
  _cache.clear();
}

// ── Convenience wrappers ──────────────────────────────────────────────────────

/**
 * Returns SFTP credentials for AERIS source.
 * Expected secret JSON: { host, port, username, password }
 */
async function getSftpCredentials() {
  return getSecret(SFTP_SECRET_NAME);
}

/**
 * Returns the MyBSS API key as a string.
 * Expected secret: plain string or { api_key: "..." }
 */
async function getMyBssApiKey() {
  const value = await getSecret(MYBSS_SECRET_NAME);
  return typeof value === 'object' ? value.api_key : value;
}

// --- run ---
async function main() {
  const sftp  = await getSftpCredentials();
  console.log('SFTP host:', sftp.host);

  const apiKey = await getMyBssApiKey();
  console.log('API Key (masked):', apiKey.slice(0, 4) + '****');
}

main().catch(console.error);
