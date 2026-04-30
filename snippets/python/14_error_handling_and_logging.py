import logging
from pathlib import Path


def configure_logger() -> logging.Logger:
    Path("output/logs").mkdir(parents=True, exist_ok=True)
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        handlers=[
            logging.FileHandler("output/logs/etl.log"),
            logging.StreamHandler(),
        ],
    )
    return logging.getLogger("etl")


def safe_divide(a: int, b: int, logger: logging.Logger) -> float:
    try:
        return a / b
    except ZeroDivisionError:
        logger.exception("Failed to divide values")
        return 0.0


if __name__ == "__main__":
    log = configure_logger()
    result = safe_divide(10, 0, log)
    log.info("Result: %s", result)
