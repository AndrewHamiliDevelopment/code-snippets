/**
 * Error handling and logging basics.
 * Python equivalent: python/14_error_handling_and_logging.py
 * Uses: built-in 'fs' module. No npm install needed.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');

function configureLogger(logFile = 'output/logs/etl.log') {
  fs.mkdirSync(path.dirname(logFile), { recursive: true });
  const stream = fs.createWriteStream(logFile, { flags: 'a' });

  function log(level, message) {
    const line = `${new Date().toISOString()} ${level} ${message}`;
    console.log(line);
    stream.write(line + '\n');
  }

  return {
    info:  msg => log('INFO ', msg),
    warn:  msg => log('WARN ', msg),
    error: msg => log('ERROR', msg),
  };
}

function safeDivide(a, b, logger) {
  try {
    if (b === 0) throw new Error('Division by zero');
    return a / b;
  } catch (err) {
    logger.error(`Failed to divide values: ${err.message}`);
    return 0;
  }
}

// --- run ---
const log = configureLogger();
const result = safeDivide(10, 0, log);
log.info(`Result: ${result}`);
