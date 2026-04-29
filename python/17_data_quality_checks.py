def check_required_fields(rows: list[dict[str, object]], required_fields: list[str]) -> list[str]:
    issues: list[str] = []

    for idx, row in enumerate(rows, start=1):
        for field in required_fields:
            value = row.get(field)
            if value is None or value == "":
                issues.append(f"Row {idx}: missing field '{field}'")

    return issues


def check_non_negative(rows: list[dict[str, object]], field: str) -> list[str]:
    issues: list[str] = []
    for idx, row in enumerate(rows, start=1):
        value = row.get(field, 0)
        try:
            if float(value) < 0:
                issues.append(f"Row {idx}: {field} is negative ({value})")
        except (TypeError, ValueError):
            issues.append(f"Row {idx}: {field} is not numeric ({value})")
    return issues


if __name__ == "__main__":
    sample = [{"name": "John", "amount": 10}, {"name": "", "amount": -5}]
    print(check_required_fields(sample, ["name", "amount"]))
    print(check_non_negative(sample, "amount"))
