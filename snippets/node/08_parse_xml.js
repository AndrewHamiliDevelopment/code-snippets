/**
 * Parse an XML file and extract records by tag name.
 * Python equivalent: python/08_parse_xml.py
 *
 * Requires: npm install fast-xml-parser
 * fast-xml-parser is the standard choice in the Node.js ecosystem.
 */

require('./load-env');

const fs = require('fs');
const { XMLParser } = require('fast-xml-parser');

/**
 * Parse an XML file and return all elements matching recordTag as an array
 * of plain objects (tag name → text value).
 * @param {string} filePath
 * @param {string} recordTag  - e.g. 'customer', 'ZoneTotal'
 * @returns {Object[]}
 */
function parseXmlRecords(filePath, recordTag) {
  const xml = fs.readFileSync(filePath, 'utf8');
  const parser = new XMLParser();
  const parsed = parser.parse(xml);

  // Traverse nested structure to find the array of records.
  const findAll = (obj, tag) => {
    if (obj === null || typeof obj !== 'object') return [];
    if (tag in obj) {
      const val = obj[tag];
      return Array.isArray(val) ? val : [val];
    }
    for (const child of Object.values(obj)) {
      const found = findAll(child, tag);
      if (found.length) return found;
    }
    return [];
  };

  return findAll(parsed, recordTag);
}

// --- run ---
// Replace with your XML file path and record tag.
// const records = parseXmlRecords('input/customers.xml', 'customer');
// console.log(records.slice(0, 2));
console.log('Update file path and record tag to run this snippet.');
