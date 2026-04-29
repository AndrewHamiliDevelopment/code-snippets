from collections.abc import Iterable


def chunked(items: list[dict[str, object]], chunk_size: int) -> Iterable[list[dict[str, object]]]:
    if chunk_size <= 0:
        raise ValueError("chunk_size must be greater than 0")
    for i in range(0, len(items), chunk_size):
        yield items[i : i + chunk_size]


if __name__ == "__main__":
    rows = [{"id": i} for i in range(1, 11)]
    for batch in chunked(rows, 3):
        print(batch)
