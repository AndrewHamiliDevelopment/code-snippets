"""
Read Secrets from AWS Secrets Manager
Used by the Extract Lambda (AERIS SFTP credentials) and the MyBSS API Wrapper
Lambda (MyBSS API key). Credentials are NEVER hardcoded or stored in environment
variables in plain text — always retrieved from Secrets Manager at runtime.
Requires: pip install boto3
"""

import json
import boto3
from functools import lru_cache

secretsmanager = boto3.client("secretsmanager")


@lru_cache(maxsize=None)
def get_secret(secret_name: str) -> dict:
    """
    Retrieve and parse a JSON secret from AWS Secrets Manager.
    Result is cached in-process so repeated calls in the same Lambda
    invocation do not incur extra API calls.

    Example secret stored in Secrets Manager:
    {
        "host": "sftp.aeris.example.com",
        "port": 22,
        "username": "aeris_user",
        "password": "s3cr3t!"
    }
    """
    response = secretsmanager.get_secret_value(SecretId=secret_name)
    return json.loads(response["SecretString"])


def get_sftp_credentials() -> dict:
    """
    Load AERIS SFTP credentials.
    Secret name is read from environment variable to keep it configurable.
    """
    import os
    secret_name = os.environ.get("AERIS_SFTP_SECRET", "iota/aeris/sftp-credentials")
    secret = get_secret(secret_name)
    return {
        "host":     secret["host"],
        "port":     int(secret.get("port", 22)),
        "username": secret["username"],
        "password": secret["password"],
    }


def get_mybss_api_key() -> str:
    """
    Load the MyBSS CreateCharge API key.
    """
    import os
    secret_name = os.environ.get("MYBSS_API_SECRET", "iota/mybss/api-key")
    secret = get_secret(secret_name)
    return secret["api_key"]


if __name__ == "__main__":
    # In Lambda: creds = get_sftp_credentials()
    # In Lambda: api_key = get_mybss_api_key()
    print("In production, this retrieves live secrets from AWS Secrets Manager.")
    print("Ensure the Lambda execution role has secretsmanager:GetSecretValue permission.")
