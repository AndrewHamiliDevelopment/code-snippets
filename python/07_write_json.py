import json
from pathlib import Path
from typing import Any


def write_json(file_path: str, payload: Any, indent: int = 2) -> None:
    path = Path(file_path)
    path.parent.mkdir(parents=True, exist_ok=True)

    with path.open("w", encoding="utf-8") as json_file:
        json.dump(payload, json_file, indent=indent, ensure_ascii=False)


if __name__ == "__main__":
    result = {
        "job": "customer_etl",
        "status": "ok",
        "rows_processed": 2,
    }
    write_json("output/meta/job_result.json", result)
    print("Wrote output/meta/job_result.json")
