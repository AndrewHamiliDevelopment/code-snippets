/**
 * Read text files from a directory.
 * Python equivalent: python/02_read_text_files.py
 * Uses: built-in 'fs' and 'path' modules.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');

/** Read a single text file and return its contents as a string. */
function readTextFile(filePath, encoding = 'utf8') {
  return fs.readFileSync(filePath, { encoding });
}

/**
 * Read all files matching an extension inside a directory.
 * Returns an object: { filePath: content, ... }
 */
function readAllTextFiles(directory, ext = '.txt') {
  const result = {};
  const files = fs.readdirSync(directory);

  for (const name of files) {
    const full = path.join(directory, name);
    if (fs.statSync(full).isFile() && path.extname(name) === ext) {
      result[full] = fs.readFileSync(full, 'utf8');
    }
  }

  return result;
}

// --- run ---
const data = readAllTextFiles('dump', '.txt');
for (const [filePath, content] of Object.entries(data)) {
  console.log(`${filePath}: ${content.slice(0, 80)}`);
}
