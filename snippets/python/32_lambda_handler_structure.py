"""
AWS Lambda Handler Structure
Every Lambda in the ETL framework follows the same pattern. This snippet
shows the standard handler used in this project, covering:
  - How AWS invokes the handler (event + context)
  - Reading the source tag from the Step Function input
  - Structured response format Step Functions expects
  - Error propagation that triggers Step Function retry/catch blocks

Lambdas in this project:
  SF_SOURCE_ETL_0  — Extract
  SF_SOURCE_ETL_1  — Parse and Validate
  SF_SOURCE_ETL_2  — Transform to D4
  SF_BSS_ETL_1     — MyBSS API Wrapper
  SF_Notification  — SES Notifications
"""

import json
import logging
import os

log = logging.getLogger()
log.setLevel(logging.INFO)


# ── Generic handler pattern ──────────────────────────────────────────────────

def handler(event: dict, context) -> dict:
    """
    AWS Lambda entry point. 'event' is the Step Function input.
    'context' provides runtime info (function name, request ID, remaining time).

    Always return a dict. Step Functions pass this as input to the next state.
    Raise an exception to trigger the Step Function Catch / Retry block.
    """
    log.info("Event received: %s", json.dumps(event))

    # Read the project source tag passed by EventBridge/Step Function.
    source = event.get("source")
    if not source:
        raise ValueError("Missing 'source' in event payload")

    # Read environment variables configured per Lambda.
    config_bucket = os.getenv("S3_CONFIG_BUCKET", "iota-config-bucket")
    landing_bucket = os.getenv("S3_RAW_BUCKET", "iota-raw-landing-bucket")

    # ---------- your ETL logic goes here ----------
    result = do_work(source, config_bucket, landing_bucket, event)
    # ----------------------------------------------

    log.info("Lambda complete: %s", json.dumps(result))
    return result


def do_work(source: str, config_bucket: str, landing_bucket: str, event: dict) -> dict:
    """Replace this with the actual Lambda logic."""
    return {
        "source": source,
        "status": "ok",
        "rows_extracted": 0,
    }


# ── Extract Lambda (SF_SOURCE_ETL_0) example ────────────────────────────────

def extract_handler(event: dict, context) -> dict:
    """
    Step 1 — Pull the raw charge file from S3 Raw Landing and read format config.
    Returns the S3 key of the raw file and format config for the next Lambda.
    """
    source = event["source"]
    raw_bucket = os.getenv("S3_RAW_BUCKET", "iota-raw-landing-bucket")
    config_bucket = os.getenv("S3_CONFIG_BUCKET", "iota-config-bucket")

    # In production, resolve the exact key from the S3 PUT event passed in.
    raw_key = event.get("raw_file_key") or f"{source}/raw/latest/charges.csv"

    return {
        "source": source,
        "raw_bucket": raw_bucket,
        "raw_key": raw_key,
        "config_bucket": config_bucket,
    }


# ── Parse and Validate Lambda (SF_SOURCE_ETL_1) example ─────────────────────

def parse_validate_handler(event: dict, context) -> dict:
    """
    Step 2 — Parse raw records, validate, send rejects to DLQ.
    Input: output of extract_handler.
    Output: validated records + counts forwarded to transform Lambda.
    """
    source = event["source"]
    # load raw file from event["raw_bucket"] / event["raw_key"]
    # load format config, run validation…
    return {
        "source": source,
        "valid_count": 0,
        "rejected_count": 0,
        "validated_records_key": f"{source}/validated/latest.json",
    }


if __name__ == "__main__":
    mock_event = {"source": "aeris", "raw_file_key": "aeris/raw/202604/charges.csv"}
    print(extract_handler(mock_event, None))
