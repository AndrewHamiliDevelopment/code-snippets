"""
Read Project Config Files from S3 Config Bucket
The ETL framework is config-driven. Each source project has four config
files in the S3 Config Bucket. This snippet shows how to load all four
and what each one looks like.

  /config/{source}/format.json          — file type, field list, delimiter
  /config/{source}/field-mapping.json   — source field → D4 field
  /config/{source}/chargecode-map.json  — source charge type → MyBSS ChargeCode
  /config/{source}/fa-msisdn.json       — Financial Account → MSISDN lookup
"""

import json
import os
import boto3

REGION = os.getenv("AWS_DEFAULT_REGION", "ap-southeast-1")
ENDPOINT = os.getenv("AWS_ENDPOINT_URL")
CONFIG_BUCKET = os.getenv("S3_CONFIG_BUCKET", "iota-config-bucket")

s3 = boto3.client("s3", region_name=REGION, endpoint_url=ENDPOINT)


def load_format_config(source: str) -> dict:
    """
    Example format.json:
    {
        "file_type": "CSV",          # CSV | XML | JSON
        "delimiter": ",",
        "encoding": "utf-8",
        "fields": ["Name", "FA_No", "ChargeType", "Amount", "EffectiveDate"]
    }
    """
    key = f"config/{source}/format.json"
    return json.loads(s3.get_object(Bucket=CONFIG_BUCKET, Key=key)["Body"].read())


def load_field_mapping(source: str) -> dict:
    """
    Example field-mapping.json:
    {
        "FA_No":          "accountNumber",
        "Amount":         "amount",
        "EffectiveDate":  "effectiveDate",
        "ChargeType":     "__chargecode_lookup__"
    }
    """
    key = f"config/{source}/field-mapping.json"
    return json.loads(s3.get_object(Bucket=CONFIG_BUCKET, Key=key)["Body"].read())


def load_chargecode_map(source: str) -> dict:
    """
    Example chargecode-map.json:
    {
        "DATA_CHARGE":   "OTC001",
        "SMS_CHARGE":    "OTC002",
        "SETUP_FEE":     "OTC003"
    }
    """
    key = f"config/{source}/chargecode-map.json"
    try:
        return json.loads(s3.get_object(Bucket=CONFIG_BUCKET, Key=key)["Body"].read())
    except s3.exceptions.NoSuchKey:
        print(f"Optional config not found: {key}. Using default value.")
        return {}


def load_fa_msisdn_lookup(source: str) -> dict:
    """
    Example fa-msisdn.json:
    {
        "FA-001": "09171234567",
        "FA-002": "09181234567"
    }
    """
    key = f"config/{source}/fa-msisdn.json"
    try:
        return json.loads(s3.get_object(Bucket=CONFIG_BUCKET, Key=key)["Body"].read())
    except s3.exceptions.NoSuchKey:
        print(f"Optional config not found: {key}. Using default value.")
        return {}


def load_all_configs(source: str) -> dict:
    """Convenience: load all four configs in one call."""
    return {
        "format": load_format_config(source),
        "field_mapping": load_field_mapping(source),
        "chargecode_map": load_chargecode_map(source),
        "fa_msisdn": load_fa_msisdn_lookup(source),
    }


if __name__ == "__main__":
    source = os.getenv("CONFIG_SOURCE", "aeris")
    configs = load_all_configs(source)
    for name, data in configs.items():
        print(f"--- {name} ---")
        print(json.dumps(data, indent=2))
