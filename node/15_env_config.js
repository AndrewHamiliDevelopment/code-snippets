/**
 * Read configuration from environment variables.
 * Python equivalent: python/15_env_config.py
 * Uses: built-in 'process.env' — no npm install needed.
 */

require('./load-env');

function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function getConfig() {
  return {
    sourceDir: process.env.SOURCE_DIR  || 'dump',
    outputDir: process.env.OUTPUT_DIR  || 'output',
    runMode:   process.env.RUN_MODE    || 'dev',
  };
}

// --- run ---
console.log(getConfig());
