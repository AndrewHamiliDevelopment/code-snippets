"""
Config-Driven XML Parsing with XPath
Used by the Parse and Validate Lambda when format.json says file_type = XML.
Source systems AERIS and OGW drop XML files. AERIS sends invoice XML
with ZoneTotals and GLID fields. XPath expressions in format.json tell the
Lambda exactly which elements to extract — no hardcoding per project.
"""

import xml.etree.ElementTree as ET


def parse_xml_with_config(xml_content: str, format_config: dict) -> list[dict[str, str]]:
    """
    Extract records from an XML string using XPath paths in format.json.

    format_config example:
        {
            "file_type": "XML",
            "record_tag": "ZoneTotal",
            "fields": {
                "FA_No":         "./FANumber",
                "GLID":          "./GLID",
                "Amount":        "./NetAmount",
                "EffectiveDate": "./InvoiceDate"
            }
        }

    Returns a list of dicts with the declared field names as keys.
    """
    root = ET.fromstring(xml_content)
    record_tag = format_config["record_tag"]
    field_xpaths: dict[str, str] = format_config.get("fields", {})

    rows: list[dict[str, str]] = []
    for element in root.findall(f".//{record_tag}"):
        row: dict[str, str] = {}
        for field_name, xpath in field_xpaths.items():
            node = element.find(xpath)
            row[field_name] = (node.text or "").strip() if node is not None else ""
        rows.append(row)

    return rows


if __name__ == "__main__":
    # Simplified AERIS invoice XML structure.
    sample_xml = """<?xml version="1.0"?>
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
</Invoice>"""

    config = {
        "file_type": "XML",
        "record_tag": "ZoneTotal",
        "fields": {
            "FA_No":         "./FANumber",
            "GLID":          "./GLID",
            "Amount":        "./NetAmount",
            "EffectiveDate": "./InvoiceDate",
        },
    }

    records = parse_xml_with_config(sample_xml, config)
    for r in records:
        print(r)
