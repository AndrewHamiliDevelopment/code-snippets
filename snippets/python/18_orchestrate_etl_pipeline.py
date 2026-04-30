import csv
import json
from pathlib import Path


def extract_csv(file_path: str) -> list[dict[str, str]]:
    with open(file_path, newline="", encoding="utf-8") as csv_file:
        return list(csv.DictReader(csv_file))


def transform(rows: list[dict[str, str]]) -> list[dict[str, object]]:
    output: list[dict[str, object]] = []
    for row in rows:
        output.append(
            {
                "name": row.get("Name", "").strip().title(),
                "address": row.get("Address", "").strip(),
                "age": int(row.get("Age", "0") or 0),
            }
        )
    return output


def load_json(file_path: str, payload: list[dict[str, object]]) -> None:
    path = Path(file_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def run() -> None:
    source_rows = extract_csv("dump/a.csv")
    cleaned_rows = transform(source_rows)
    load_json("output/final/customers.json", cleaned_rows)
    print(f"Pipeline complete. Rows: {len(cleaned_rows)}")


if __name__ == "__main__":
    run()
