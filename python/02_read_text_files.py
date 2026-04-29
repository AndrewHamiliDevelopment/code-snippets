from pathlib import Path


def read_text_file(file_path: str, encoding: str = "utf-8") -> str:
    path = Path(file_path)
    return path.read_text(encoding=encoding)


def read_all_text_files(directory: str, pattern: str = "*.txt") -> dict[str, str]:
    contents: dict[str, str] = {}
    for path in Path(directory).glob(pattern):
        if path.is_file():
            contents[str(path)] = path.read_text(encoding="utf-8")
    return contents


if __name__ == "__main__":
    data = read_all_text_files("dump", "*.txt")
    for file_name, content in data.items():
        print(f"{file_name}: {content[:80]}")
