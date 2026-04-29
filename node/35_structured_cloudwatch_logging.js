/**
 * Structured JSON logging for AWS CloudWatch.
 * Python equivalent: python/35_structured_cloudwatch_logging.py
 * Uses: pure JavaScript — no npm install needed.
 *
 * CloudWatch Logs Insights can query structured JSON logs using:
 *   fields @timestamp, phase, source, message
 *
 * Each log call writes one JSON line to stdout, which Lambda's log agent
 * forwards to CloudWatch automatically.
 */

require('./load-env');

/** Supported log levels (matching Python logging). */
const LEVELS = { DEBUG: 10, INFO: 20, WARN: 30, ERROR: 40 };

/**
 * Create a structured logger that emits JSON lines to stdout.
 *
 * @param {string} name     - logger name, e.g. 'iota-extract-lambda'
 * @param {string} [level]  - minimum level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR'
 */
function createLogger(name, level = 'INFO') {
  const minLevel = LEVELS[level.toUpperCase()] ?? LEVELS.INFO;

  const emit = (levelName, message, extra = {}) => {
    if ((LEVELS[levelName] ?? 0) < minLevel) return;
    const entry = {
      timestamp: new Date().toISOString(),
      level:     levelName,
      logger:    name,
      message,
      ...extra,
    };
    console.log(JSON.stringify(entry));
  };

  return {
    debug: (msg, extra)  => emit('DEBUG', msg, extra),
    info:  (msg, extra)  => emit('INFO',  msg, extra),
    warn:  (msg, extra)  => emit('WARN',  msg, extra),
    error: (msg, extra)  => emit('ERROR', msg, extra),
  };
}

/**
 * Log a standard ETL lifecycle event.
 * Mirrors the Python log_etl_event() helper.
 *
 * @param {Object} logger
 * @param {string} phase   - e.g. 'EXTRACT', 'PARSE', 'VALIDATE', 'TRANSFORM', 'LOAD'
 * @param {string} source  - e.g. 'iota', 'aeris', 'm360'
 * @param {Object} [extra] - any additional key-value pairs to include
 */
function logEtlEvent(logger, phase, source, extra = {}) {
  logger.info(`ETL phase: ${phase}`, { phase, source, ...extra });
}

// --- run ---
const logger = createLogger('iota-transform-lambda', 'DEBUG');

logEtlEvent(logger, 'START',    'iota', { billingMonth: '202604' });
logEtlEvent(logger, 'EXTRACT',  'iota', { recordsRead: 150 });
logEtlEvent(logger, 'VALIDATE', 'iota', { valid: 148, rejected: 2 });
logEtlEvent(logger, 'LOAD',     'iota', { chargesLoaded: 148 });

logger.warn('Rejected records sent to DLQ', { count: 2, queueUrl: 'https://sqs.../iota-etl-dlq' });
logger.error('SOAP call failed', { chargeCode: 'OTC001', error: 'Connection timed out' });
