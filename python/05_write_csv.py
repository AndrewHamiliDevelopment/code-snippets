import csv
from pathlib import Path


def write_csv(file_path: str, rows: list[dict[str, object]], fieldnames: list[str]) -> None:
    path = Path(file_path)
    path.parent.mkdir(parents=True, exist_ok=True)

    with path.open("w", newline="", encoding="utf-8") as csv_file:
        writer = csv.DictWriter(csv_file, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow(row)


if __name__ == "__main__":
    sample_rows = [
        {"name": "John", "city": "Pasig", "age": 21},
        {"name": "Andrea", "city": "Mandaluyong", "age": 22},
    ]
    write_csv("output/clean/customers.csv", sample_rows, ["name", "city", "age"])
    print("Wrote output/clean/customers.csv")
