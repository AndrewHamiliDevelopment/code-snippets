/**
 * Date string to Unix timestamp conversion.
 * Python equivalent: python/29_convert_to_unix_timestamp.py
 * Uses: pure JavaScript Date — no npm install needed.
 *
 * The D4 payload requires effectiveDate as a Unix timestamp (integer seconds).
 */

require('./load-env');

/** Convert a YYYY-MM-DD date string to a UTC Unix timestamp. */
function dateStrToUnix(dateStr) {
  const dt = new Date(dateStr + 'T00:00:00Z');
  if (isNaN(dt.getTime())) throw new Error(`Invalid date: ${dateStr}`);
  return Math.floor(dt.getTime() / 1000);
}

/** Convert a Unix timestamp back to a YYYY-MM-DD string (UTC). */
function unixToDateStr(unixTs) {
  return new Date(unixTs * 1000).toISOString().slice(0, 10);
}

/**
 * Try multiple date formats and return a Unix timestamp.
 * Handles inconsistent source system date formats.
 */
function parseFlexibleDate(dateStr) {
  const parsers = [
    // YYYY-MM-DD
    d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T00:00:00Z') : null,
    // DD/MM/YYYY
    d => { const [day, mon, yr] = d.split('/'); return new Date(`${yr}-${mon}-${day}T00:00:00Z`); },
    // MM/DD/YYYY
    d => { const [mon, day, yr] = d.split('/'); return new Date(`${yr}-${mon}-${day}T00:00:00Z`); },
    // YYYYMMDD
    d => /^\d{8}$/.test(d) ? new Date(`${d.slice(0,4)}-${d.slice(4,6)}-${d.slice(6,8)}T00:00:00Z`) : null,
    // ISO with time
    d => new Date(d),
  ];

  for (const fn of parsers) {
    try {
      const dt = fn(dateStr);
      if (dt && !isNaN(dt.getTime())) return Math.floor(dt.getTime() / 1000);
    } catch { /* try next */ }
  }
  throw new Error(`Cannot parse date: ${dateStr}`);
}

// --- run ---
const dateInput = '2026-04-01';
const ts = dateStrToUnix(dateInput);
console.log(`'${dateInput}' as Unix timestamp: ${ts}`);
console.log(`Back to string: ${unixToDateStr(ts)}`);

module.exports = { dateStrToUnix, unixToDateStr, parseFlexibleDate };

if (require.main === module) {
  for (const sample of ['2026-04-15', '15/04/2026', '04/15/2026', '20260415']) {
    console.log(`${sample.padEnd(25)} → ${parseFlexibleDate(sample)}`);
  }
}
