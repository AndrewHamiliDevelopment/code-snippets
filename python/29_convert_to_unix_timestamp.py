"""
Date and Timestamp Conversions
The D4 payload requires effectiveDate as a Unix timestamp (integer seconds
since epoch). Source files deliver dates in various string formats.
This snippet shows how to parse date strings and convert them.
"""

from datetime import datetime, timezone


def date_str_to_unix(date_str: str, fmt: str = "%Y-%m-%d") -> int:
    """
    Convert a date string to a UTC Unix timestamp (integer).

    >>> date_str_to_unix("2026-04-01")  # Unix timestamp for 2026-04-01 UTC
    """
    dt = datetime.strptime(date_str, fmt).replace(tzinfo=timezone.utc)
    return int(dt.timestamp())


def unix_to_date_str(unix_ts: int, fmt: str = "%Y-%m-%d") -> str:
    """Convert a Unix timestamp back to a human-readable date string."""
    return datetime.fromtimestamp(unix_ts, tz=timezone.utc).strftime(fmt)


def parse_flexible_date(date_str: str) -> int:
    """
    Try multiple common date formats and return a Unix timestamp.
    Useful when source systems are inconsistent.
    """
    formats = [
        "%Y-%m-%d",
        "%d/%m/%Y",
        "%m/%d/%Y",
        "%Y%m%d",
        "%Y-%m-%dT%H:%M:%S",
    ]
    for fmt in formats:
        try:
            return date_str_to_unix(date_str, fmt)
        except ValueError:
            continue
    raise ValueError(f"Cannot parse date: {date_str!r}. Tried formats: {formats}")


if __name__ == "__main__":
    date_input = "2026-04-01"
    ts = date_str_to_unix(date_input)
    print(f"'{date_input}' as Unix timestamp: {ts}")
    print(f"Back to string: {unix_to_date_str(ts)}")

    for sample in ["2026-04-15", "15/04/2026", "04/15/2026", "20260415"]:
        print(f"{sample!r:25} → {parse_flexible_date(sample)}")
