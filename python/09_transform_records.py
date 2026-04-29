from datetime import datetime


def normalize_customer_record(row: dict[str, str]) -> dict[str, object]:
    return {
        "name": row.get("Name", "").strip().title(),
        "address": row.get("Address", "").strip(),
        "age": int(row.get("Age", "0") or 0),
        "loaded_at": datetime.utcnow().isoformat(timespec="seconds"),
    }


def transform_records(rows: list[dict[str, str]]) -> list[dict[str, object]]:
    return [normalize_customer_record(row) for row in rows]


if __name__ == "__main__":
    sample = [{"Name": "john", "Address": " Pasig ", "Age": "21"}]
    print(transform_records(sample))
