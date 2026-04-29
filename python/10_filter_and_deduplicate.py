def filter_valid_age(rows: list[dict[str, object]], min_age: int = 18) -> list[dict[str, object]]:
    valid_rows = []
    for row in rows:
        age = int(row.get("age", 0))
        if age >= min_age:
            valid_rows.append(row)
    return valid_rows


def deduplicate_by_key(rows: list[dict[str, object]], key: str) -> list[dict[str, object]]:
    seen: set[object] = set()
    unique_rows: list[dict[str, object]] = []
    for row in rows:
        value = row.get(key)
        if value not in seen:
            seen.add(value)
            unique_rows.append(row)
    return unique_rows


if __name__ == "__main__":
    sample = [
        {"name": "John", "age": 21},
        {"name": "John", "age": 21},
        {"name": "Ana", "age": 16},
    ]
    print(deduplicate_by_key(filter_valid_age(sample), "name"))
