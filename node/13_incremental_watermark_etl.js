/**
 * Incremental / delta load using a watermark file.
 * Python equivalent: python/13_incremental_watermark_etl.py
 * Uses: built-in 'fs' and 'path' modules.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');

const STATE_FILE = 'output/state/watermark.json';

function loadLastWatermark(defaultValue = '1970-01-01T00:00:00') {
  if (!fs.existsSync(STATE_FILE)) return defaultValue;
  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  return state.last_watermark || defaultValue;
}

function saveLastWatermark(value) {
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  fs.writeFileSync(STATE_FILE, JSON.stringify({ last_watermark: value }, null, 2), 'utf8');
}

/**
 * Return only records where watermarkField > lastWatermark (string comparison works
 * for ISO timestamps: "2026-04-29T..." > "2026-04-28T...").
 */
function filterIncremental(rows, watermarkField, lastWatermark) {
  return rows.filter(row => (row[watermarkField] || '') > lastWatermark);
}

// --- run ---
const source = [
  { id: '1', updated_at: '2026-04-28T10:00:00' },
  { id: '2', updated_at: '2026-04-29T10:00:00' },
];

const last  = loadLastWatermark();
const delta = filterIncremental(source, 'updated_at', last);

if (delta.length) {
  const newWatermark = delta.map(r => r.updated_at).sort().at(-1);
  saveLastWatermark(newWatermark);
}

console.log(delta);
