def inner_join(
    left_rows: list[dict[str, object]],
    right_rows: list[dict[str, object]],
    left_key: str,
    right_key: str,
) -> list[dict[str, object]]:
    right_index = {row[right_key]: row for row in right_rows if right_key in row}
    joined: list[dict[str, object]] = []

    for left in left_rows:
        key = left.get(left_key)
        if key in right_index:
            joined.append({**left, **right_index[key]})

    return joined


if __name__ == "__main__":
    customers = [{"customer_id": 1, "name": "John"}, {"customer_id": 2, "name": "Ana"}]
    balances = [{"id": 1, "balance": 100.5}]
    print(inner_join(customers, balances, "customer_id", "id"))
