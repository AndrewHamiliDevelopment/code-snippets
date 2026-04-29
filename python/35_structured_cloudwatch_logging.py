"""
Structured CloudWatch Logging
All Lambdas automatically emit logs to CloudWatch. This snippet shows the
structured JSON logging pattern used in this project so that CloudWatch
Insights queries and metric filters can parse log fields reliably.

CloudWatch Insights query examples:
  fields @timestamp, source, phase, rows_processed
  | filter phase = "VALIDATE"
  | sort @timestamp desc

  fields @timestamp, source, error
  | filter ispresent(error)
"""

import json
import logging
import os


def get_logger(name: str = "etl") -> logging.Logger:
    """
    Return a logger configured to emit structured JSON lines.
    In AWS Lambda, stdout goes directly to CloudWatch Logs.
    """
    logger = logging.getLogger(name)
    if not logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(_JSONFormatter())
        logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    return logger


class _JSONFormatter(logging.Formatter):
    """Format every log record as a single-line JSON object."""

    def format(self, record: logging.LogRecord) -> str:
        log_obj: dict = {
            "timestamp": self.formatTime(record, "%Y-%m-%dT%H:%M:%S"),
            "level": record.levelname,
            "message": record.getMessage(),
        }
        # Merge any extra fields attached via logger.info("…", extra={…})
        for key, value in record.__dict__.items():
            if key not in (
                "args", "created", "exc_info", "exc_text", "filename",
                "funcName", "levelname", "levelno", "lineno", "message",
                "module", "msecs", "msg", "name", "pathname",
                "process", "processName", "relativeCreated",
                "stack_info", "thread", "threadName",
            ):
                log_obj[key] = value
        if record.exc_info:
            log_obj["exception"] = self.formatException(record.exc_info)
        return json.dumps(log_obj, ensure_ascii=False)


def log_etl_event(
    logger: logging.Logger,
    phase: str,
    source: str,
    **kwargs,
) -> None:
    """
    Emit a structured log event tied to a specific ETL phase and project.
    Any extra keyword arguments are included as top-level JSON fields.
    """
    logger.info(
        f"{phase} | {source}",
        extra={"phase": phase, "source": source, **kwargs},
    )


if __name__ == "__main__":
    log = get_logger("etl")

    log_etl_event(log, "EXTRACT",   "iota", raw_key="iota/raw/202604/charges.xml", status="started")
    log_etl_event(log, "VALIDATE",  "iota", valid_count=98, rejected_count=2)
    log_etl_event(log, "TRANSFORM", "iota", d4_key="iota/FA-001/202604.json", status="ok")
    log_etl_event(log, "LOAD",      "iota", fa_no="FA-001", success=98, failed=0)

    try:
        raise ValueError("Simulated error")
    except ValueError:
        log.exception("Unexpected error during LOAD phase", extra={"phase": "LOAD", "source": "iota"})
