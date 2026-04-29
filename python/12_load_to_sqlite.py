import sqlite3
from pathlib import Path


def create_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS customers (
            name TEXT,
            address TEXT,
            age INTEGER,
            loaded_at TEXT
        )
        """
    )


def load_rows(conn: sqlite3.Connection, rows: list[dict[str, object]]) -> None:
    conn.executemany(
        """
        INSERT INTO customers (name, address, age, loaded_at)
        VALUES (:name, :address, :age, :loaded_at)
        """,
        rows,
    )
    conn.commit()


if __name__ == "__main__":
    Path("output/db").mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect("output/db/etl_demo.sqlite")
    create_table(connection)
    load_rows(
        connection,
        [{"name": "John", "address": "Pasig", "age": 21, "loaded_at": "2026-04-29T08:00:00"}],
    )
    print("Loaded 1 row into output/db/etl_demo.sqlite")
    connection.close()
