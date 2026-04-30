/**
 * List files in a directory.
 * Python equivalent: python/01_list_files.py
 * Uses: built-in 'fs' and 'path' modules — no npm install needed.
 */

require('./load-env');

const fs = require('fs');
const path = require('path');

/**
 * Returns an array of full file paths matching an optional extension filter.
 * @param {string} directory
 * @param {string} [ext] - e.g. '.csv', '.xml'. Omit to list all files.
 * @returns {string[]}
 */
function listFiles(directory, ext) {
  if (!fs.existsSync(directory)) {
    throw new Error(`Directory not found: ${directory}`);
  }

  return fs.readdirSync(directory)
    .filter(name => {
      const full = path.join(directory, name);
      const isFile = fs.statSync(full).isFile();
      return ext ? isFile && path.extname(name) === ext : isFile;
    })
    .map(name => path.join(directory, name));
}

// --- run ---
const files = listFiles('dump');
files.forEach(f => console.log(f));
