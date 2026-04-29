from pathlib import Path


def write_text_file(file_path: str, content: str, encoding: str = "utf-8") -> None:
    path = Path(file_path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding=encoding)


if __name__ == "__main__":
    sample = "ETL output generated successfully."
    write_text_file("output/logs/etl_status.txt", sample)
    print("Wrote output/logs/etl_status.txt")
