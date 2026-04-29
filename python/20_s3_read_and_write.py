"""
S3 Read and Write Operations
Used by every Lambda in the pipeline:
- Extract Lambda: GET raw charge file from Raw Landing bucket.
- Config reader: GET format.json / field-mapping.json from Config Bucket.
- Transform Lambda: PUT D4 payload to Billing Drop Zone.
- Archive step: PUT D4 payload copy to Archive Bucket.
Requires: pip install boto3
"""

import json
import os
import boto3

REGION = os.getenv("AWS_DEFAULT_REGION", "ap-southeast-1")
ENDPOINT = os.getenv("AWS_ENDPOINT_URL")
CONFIG_BUCKET = os.getenv("S3_CONFIG_BUCKET", "iota-config-bucket")
DROPZONE_BUCKET = os.getenv("S3_DROPZONE_BUCKET", "iota-billing-dropzone")
CONFIG_SOURCE = os.getenv("CONFIG_SOURCE", "aeris")

s3 = boto3.client("s3", region_name=REGION, endpoint_url=ENDPOINT)


# ── Read ────────────────────────────────────────────────────────────────────

def read_s3_bytes(bucket: str, key: str) -> bytes:
    """Download any file from S3 as raw bytes."""
    response = s3.get_object(Bucket=bucket, Key=key)
    return response["Body"].read()


def read_s3_text(bucket: str, key: str, encoding: str = "utf-8") -> str:
    """Download a text file (CSV, XML) from S3."""
    return read_s3_bytes(bucket, key).decode(encoding)


def read_s3_json(bucket: str, key: str) -> dict:
    """Download and parse a JSON config file from S3."""
    return json.loads(read_s3_bytes(bucket, key))


# ── Write ────────────────────────────────────────────────────────────────────

def write_s3_json(bucket: str, key: str, payload: dict | list) -> None:
    """Serialize payload as JSON and upload to S3."""
    body = json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8")
    s3.put_object(
        Bucket=bucket,
        Key=key,
        Body=body,
        ContentType="application/json",
    )


def write_s3_text(bucket: str, key: str, content: str, encoding: str = "utf-8") -> None:
    """Upload a text string to S3."""
    s3.put_object(
        Bucket=bucket,
        Key=key,
        Body=content.encode(encoding),
        ContentType="text/plain",
    )


if __name__ == "__main__":
    # Load a format config the same way the Extract Lambda does.
    config = read_s3_json(
        bucket=CONFIG_BUCKET,
        key=f"config/{CONFIG_SOURCE}/format.json",
    )
    print(config)

    # Write a D4 payload the same way the Transform Lambda does.
    d4 = [{"accountNumber": "FA-001", "chargeCode": "OTC001", "amount": 500.00}]
    write_s3_json(
        bucket=DROPZONE_BUCKET,
        key=f"{CONFIG_SOURCE}/FA-001/202604.json",
        payload=d4,
    )
    print("D4 payload written to drop zone.")
