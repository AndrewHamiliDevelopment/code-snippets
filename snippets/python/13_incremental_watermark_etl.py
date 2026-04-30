import json
from pathlib import Path


STATE_FILE = Path("output/state/watermark.json")


def load_last_watermark(default_value: str = "1970-01-01T00:00:00") -> str:
    if not STATE_FILE.exists():
        return default_value
    return json.loads(STATE_FILE.read_text(encoding="utf-8")).get("last_watermark", default_value)


def save_last_watermark(value: str) -> None:
    STATE_FILE.parent.mkdir(parents=True, exist_ok=True)
    STATE_FILE.write_text(json.dumps({"last_watermark": value}, indent=2), encoding="utf-8")


def filter_incremental(rows: list[dict[str, str]], watermark_field: str, last_watermark: str) -> list[dict[str, str]]:
    return [row for row in rows if row.get(watermark_field, "") > last_watermark]


if __name__ == "__main__":
    source = [
        {"id": "1", "updated_at": "2026-04-28T10:00:00"},
        {"id": "2", "updated_at": "2026-04-29T10:00:00"},
    ]
    last = load_last_watermark()
    delta = filter_incremental(source, "updated_at", last)
    if delta:
        save_last_watermark(max(r["updated_at"] for r in delta))
    print(delta)
