/**
 * Generic retry with exponential backoff.
 * Python equivalent: python/31_retry_with_exponential_backoff.py
 * Uses: pure JavaScript — no npm install needed.
 *
 * Useful for SOAP API calls, S3 writes, SQS sends, and any I/O that may
 * return transient errors.
 */

require('./load-env');

/**
 * Execute an async function with exponential backoff on failure.
 *
 * @param {Function}  fn           - async function to call; receives no arguments
 * @param {Object}    [options]
 * @param {number}    [options.maxRetries=3]    - max number of retry attempts
 * @param {number}    [options.baseDelay=1000]  - initial delay in milliseconds
 * @param {number}    [options.factor=2]        - multiplier applied after each attempt
 * @param {Function}  [options.shouldRetry]     - (error) => boolean; default: always true
 * @param {Function}  [options.onRetry]         - (attempt, error) => void; called before each retry
 * @returns {Promise<*>} resolved value of fn()
 */
async function retryWithBackoff(fn, {
  maxRetries  = 3,
  baseDelay   = 1000,
  factor      = 2,
  shouldRetry = () => true,
  onRetry     = (attempt, err) => {
    console.warn(`Retry ${attempt}/${maxRetries} after: ${err.message}`);
  },
} = {}) {
  let lastError;
  for (let attempt = 1; attempt <= maxRetries + 1; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt > maxRetries || !shouldRetry(err)) throw err;
      const delay = baseDelay * Math.pow(factor, attempt - 1);
      onRetry(attempt, err);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

// --- run ---
async function unreliable() {
  if (Math.random() < 0.7) throw new Error('Transient SOAP timeout');
  return 'CHG-999';
}

async function main() {
  const chargeId = await retryWithBackoff(unreliable, {
    maxRetries: 5,
    baseDelay:  500,
    factor:     2,
    onRetry:    (attempt, err) => console.log(`  Attempt ${attempt} failed: ${err.message}`),
  });
  console.log(`Created charge: ${chargeId}`);
}

main().catch(console.error);
