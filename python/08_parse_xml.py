import xml.etree.ElementTree as ET


def parse_xml_records(file_path: str, record_tag: str) -> list[dict[str, str]]:
    tree = ET.parse(file_path)
    root = tree.getroot()
    rows: list[dict[str, str]] = []

    for item in root.findall(f".//{record_tag}"):
        row: dict[str, str] = {}
        for child in item:
            row[child.tag] = (child.text or "").strip()
        rows.append(row)

    return rows


if __name__ == "__main__":
    # Example only; replace with your XML source path and record tag.
    # records = parse_xml_records("input/customers.xml", "customer")
    # print(records[:2])
    print("Update file path and record tag to run this snippet.")
