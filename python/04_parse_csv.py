import csv


def parse_csv(file_path: str) -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    with open(file_path, newline="", encoding="utf-8") as csv_file:
        reader = csv.DictReader(csv_file)
        for row in reader:
            rows.append(dict(row))
    return rows


if __name__ == "__main__":
    records = parse_csv("dump/a.csv")
    print(f"Row count: {len(records)}")
    if records:
        print(records[0])
