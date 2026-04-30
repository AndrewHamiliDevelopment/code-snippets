"""
Send SES Notification Emails
Used by the Notification Lambda (SF_Notification). Sends email alerts:
  - ETL start: notifies the project team when a charge file begins processing.
  - ETL complete: reports valid count, rejected count, D4 payload S3 location.
  - Load complete: reports success and failed charge counts per enterprise.
Requires: pip install boto3
SES sender address must be verified in AWS SES.
"""

import os
import boto3

REGION = os.getenv("AWS_DEFAULT_REGION", "ap-southeast-1")
ENDPOINT = os.getenv("AWS_ENDPOINT_URL")

ses = boto3.client("ses", region_name=REGION, endpoint_url=ENDPOINT)

SENDER = os.getenv("SES_SENDER", "etl-alerts@globe.com.ph")


def send_etl_start_notification(
    recipient: str,
    source: str,
    raw_file_key: str,
) -> None:
    """Notify the project team that ETL processing has started."""
    subject = f"[{source.upper()}] ETL Pipeline Started"
    body = (
        f"The ETL pipeline for {source.upper()} has started.\n\n"
        f"Source file: {raw_file_key}\n\n"
        "You will receive another email when processing is complete."
    )
    _send_email(recipient, subject, body)


def send_etl_complete_notification(
    recipient: str,
    source: str,
    valid_count: int,
    rejected_count: int,
    d4_payload_key: str,
) -> None:
    """Notify the project team when ETL transformation is complete."""
    subject = f"[{source.upper()}] ETL Pipeline Complete"
    body = (
        f"ETL pipeline for {source.upper()} completed.\n\n"
        f"  Records valid:    {valid_count}\n"
        f"  Records rejected: {rejected_count}\n"
        f"  D4 payload key:   {d4_payload_key}\n\n"
    )
    if rejected_count > 0:
        body += "Review rejected records in the Dead Letter Queue.\n"
    _send_email(recipient, subject, body)


def send_load_complete_notification(
    recipient: str,
    source: str,
    fa_no: str,
    success_count: int,
    failed_count: int,
    archive_key: str,
) -> None:
    """Notify the B2B Account Manager when the MyBSS load phase is done."""
    subject = f"[{source.upper()}] MyBSS Load Complete — {fa_no}"
    body = (
        f"MyBSS load for {source.upper()} / {fa_no} completed.\n\n"
        f"  Charges posted:  {success_count}\n"
        f"  Charges failed:  {failed_count}\n"
        f"  Archive location: {archive_key}\n\n"
    )
    if failed_count > 0:
        body += "Failed charges have been sent to the Dead Letter Queue for review.\n"
    _send_email(recipient, subject, body)


def _send_email(recipient: str, subject: str, body: str) -> None:
    ses.send_email(
        Source=SENDER,
        Destination={"ToAddresses": [recipient]},
        Message={
            "Subject": {"Data": subject, "Charset": "UTF-8"},
            "Body": {"Text": {"Data": body, "Charset": "UTF-8"}},
        },
    )


if __name__ == "__main__":
    print("SES snippet loaded. In Lambda, call the send_* functions after each ETL phase.")
