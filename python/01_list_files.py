from pathlib import Path


def list_files(directory: str, pattern: str = "*") -> list[Path]:
    base = Path(directory)
    if not base.exists():
        raise FileNotFoundError(f"Directory not found: {directory}")
    return [p for p in base.glob(pattern) if p.is_file()]


if __name__ == "__main__":
    files = list_files("dump", "*.*")
    for f in files:
        print(f)
