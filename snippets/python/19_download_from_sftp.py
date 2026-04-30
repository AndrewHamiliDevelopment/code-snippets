"""
SFTP File Download
Used by the Extract Lambda to pull AERIS invoice XML files from the
external AERIS SFTP server. Credentials come from AWS Secrets Manager.
Requires: pip install paramiko
"""

import io
import paramiko


def get_sftp_client(host: str, port: int, username: str, password: str) -> paramiko.SFTPClient:
    transport = paramiko.Transport((host, port))
    transport.connect(username=username, password=password)
    return paramiko.SFTPClient.from_transport(transport)


def download_file_as_bytes(
    sftp: paramiko.SFTPClient, remote_path: str
) -> bytes:
    """Download a remote file and return its raw bytes."""
    buffer = io.BytesIO()
    sftp.getfo(remote_path, buffer)
    buffer.seek(0)
    return buffer.read()


def list_remote_files(sftp: paramiko.SFTPClient, remote_dir: str) -> list[str]:
    """List all file names in a remote directory."""
    return sftp.listdir(remote_dir)


if __name__ == "__main__":
    # Replace these values with real credentials (load from Secrets Manager in Lambda).
    HOST = "sftp.aeris.example.com"
    PORT = 22
    USERNAME = "aeris_user"
    PASSWORD = "secret"
    REMOTE_DIR = "/invoices/2026-04/"

    client = get_sftp_client(HOST, PORT, USERNAME, PASSWORD)
    files = list_remote_files(client, REMOTE_DIR)
    print(f"Remote files: {files}")

    for file_name in files:
        content = download_file_as_bytes(client, f"{REMOTE_DIR}{file_name}")
        print(f"Downloaded {file_name}: {len(content)} bytes")

    client.close()
