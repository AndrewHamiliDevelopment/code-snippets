"""
Send Rejected Records to SQS Dead Letter Queue (DLQ)
Used by the Parse and Validate Lambda and the MyBSS API Wrapper Lambda.
Records that fail validation or exhaust all API retries are sent here
for manual review by the B2B Account Manager.
Each message includes the original record plus the rejection reason.
Requires: pip install boto3
"""

import json
import boto3

sqs = boto3.client("sqs")

DLQ_URL = "https://sqs.ap-southeast-1.amazonaws.com/123456789012/iota-etl-dlq"


def send_to_dlq(
    queue_url: str,
    record: dict,
    reason: str,
    source: str,
) -> None:
    """
    Send a single rejected record to the Dead Letter Queue.
    Attaches the source project tag and rejection reason as message attributes.
    """
    message = {
        "source": source,
        "rejection_reason": reason,
        "record": record,
    }

    sqs.send_message(
        QueueUrl=queue_url,
        MessageBody=json.dumps(message, ensure_ascii=False),
        MessageAttributes={
            "source": {
                "StringValue": source,
                "DataType": "String",
            },
            "reason": {
                "StringValue": reason,
                "DataType": "String",
            },
        },
    )


def send_batch_to_dlq(
    queue_url: str,
    rejected_records: list[dict],
    source: str,
) -> int:
    """
    Send all rejected records to the DLQ.
    Returns the count of messages sent.
    """
    for record in rejected_records:
        reasons = record.get("rejection_reasons", ["Unknown rejection"])
        reason_str = "; ".join(reasons) if isinstance(reasons, list) else str(reasons)
        send_to_dlq(queue_url, record, reason_str, source)
    return len(rejected_records)


if __name__ == "__main__":
    rejected = [
        {
            "FA_No": "FA-999",
            "Amount": "500.00",
            "rejection_reasons": ["FA_No not found in FA-MSISDN lookup: FA-999"],
        }
    ]
    count = send_batch_to_dlq(DLQ_URL, rejected, source="iota")
    print(f"Sent {count} record(s) to DLQ.")
