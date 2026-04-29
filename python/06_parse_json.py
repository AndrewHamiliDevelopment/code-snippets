import json
from pathlib import Path
from typing import Any


def parse_json(file_path: str) -> Any:
    path = Path(file_path)
    with path.open("r", encoding="utf-8") as json_file:
        return json.load(json_file)


if __name__ == "__main__":
    payload = parse_json("dump/a.json")
    print(type(payload).__name__)
    print(payload)
