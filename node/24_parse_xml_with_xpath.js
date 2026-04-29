/**
 * Config-driven XML parsing using element paths from format.json.
 * Python equivalent: python/24_parse_xml_with_xpath.py
 *
 * Requires: npm install fast-xml-parser
 * Used when format.json says file_type = "XML" (AERIS invoice XML, OGW).
 */

require('./load-env');

const { XMLParser } = require('fast-xml-parser');

/**
 * Extract records from an XML string using the config from format.json.
 *
 * format.json example:
 * {
 *   "file_type": "XML",
 *   "record_tag": "ZoneTotal",
 *   "fields": {
 *     "FA_No":         "FANumber",
 *     "GLID":          "GLID",
 *     "Amount":        "NetAmount",
 *     "EffectiveDate": "InvoiceDate"
 *   }
 * }
 *
 * Note: fast-xml-parser does not support XPath; field names are direct child
 * element names inside each record_tag element. This mirrors the Python
 * XPath equivalent for single-level field access.
 */
function parseXmlWithConfig(xmlContent, formatConfig) {
  const parser = new XMLParser({ ignoreAttributes: false });
  const parsed = parser.parse(xmlContent);

  const recordTag  = formatConfig.record_tag;
  const fieldMap   = formatConfig.fields || {};

  // Find the array of record elements anywhere in the document.
  const findAll = (obj, tag) => {
    if (!obj || typeof obj !== 'object') return [];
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

  const elements = findAll(parsed, recordTag);

  return elements.map(el => {
    const row = {};
    for (const [fieldName, xmlTag] of Object.entries(fieldMap)) {
      const val = el[xmlTag];
      row[fieldName] = val !== undefined ? String(val).trim() : '';
    }
    return row;
  });
}

// --- run ---
const sampleXml = `<?xml version="1.0"?>
<Invoice>
  <InvoiceNumber>INV-2026-0001</InvoiceNumber>
  <ZoneTotal>
    <FANumber>FA-001</FANumber>
    <GLID>GL-DATA-01</GLID>
    <NetAmount>1500.00</NetAmount>
    <InvoiceDate>2026-04-01</InvoiceDate>
  </ZoneTotal>
  <ZoneTotal>
    <FANumber>FA-002</FANumber>
    <GLID>GL-SMS-01</GLID>
    <NetAmount>300.00</NetAmount>
    <InvoiceDate>2026-04-01</InvoiceDate>
  </ZoneTotal>
</Invoice>`;

const config = {
  file_type:  'XML',
  record_tag: 'ZoneTotal',
  fields: {
    FA_No:         'FANumber',
    GLID:          'GLID',
    Amount:        'NetAmount',
    EffectiveDate: 'InvoiceDate',
  },
};

const records = parseXmlWithConfig(sampleXml, config);
records.forEach(r => console.log(r));
