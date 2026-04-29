/**
 * Split a large array into smaller chunks for batch processing.
 * Python equivalent: python/16_batch_chunk_processing.py
 * Uses: pure JavaScript — no npm install needed.
 */

require('./load-env');

/**
 * Generator that yields successive chunks of the given size.
 * @param {any[]} items
 * @param {number} chunkSize
 */
function* chunked(items, chunkSize) {
  if (chunkSize <= 0) throw new Error('chunkSize must be greater than 0');
  for (let i = 0; i < items.length; i += chunkSize) {
    yield items.slice(i, i + chunkSize);
  }
}

// --- run ---
const rows = Array.from({ length: 10 }, (_, i) => ({ id: i + 1 }));
for (const batch of chunked(rows, 3)) {
  console.log(batch);
}
