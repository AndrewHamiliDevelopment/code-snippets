import os
import time
import boto3
from watchdog.observers.polling import PollingObserver as Observer
from watchdog.events import FileSystemEventHandler

# Fetch configurations dynamically from environment variables
ENDPOINT_URL = os.environ.get('AWS_ENDPOINT_URL', 'http://localhost:4566')
ACCESS_KEY = os.environ.get('AWS_ACCESS_KEY_ID', 'mock')
SECRET_KEY = os.environ.get('AWS_SECRET_ACCESS_KEY', 'mock')
REGION = os.environ.get('AWS_DEFAULT_REGION', 'us-east-1')

s3_client = boto3.client(
    's3', 
    endpoint_url=ENDPOINT_URL, 
    aws_access_key_id=ACCESS_KEY, 
    aws_secret_access_key=SECRET_KEY, 
    region_name=REGION
)

class SFTPToS3Handler(FileSystemEventHandler):
    def wait_for_file_to_finish(self, file_path):
        """Waits until the file size stops changing (SFTP upload completed)"""
        historical_size = -1
        while True:
            try:
                current_size = os.path.getsize(file_path)
                if current_size == historical_size and current_size > 0:
                    # Size hasn't changed in the last sleep interval; upload is done
                    break
                historical_size = current_size
            except OSError:
                # File might be temporarily locked or unavailable
                pass
            time.sleep(0.5)

    def on_created(self, event):
        if event.is_directory:
            return
        
        file_path = event.src_path
        file_name = os.path.basename(file_path)
        
        # Wait for the file transfer stream to close fully
        print(f"[SFTP] Detected incoming file: {file_name}. Waiting for upload completion...")
        self.wait_for_file_to_finish(file_path)
        
        print(f"[SFTP] File upload finished. Syncing {file_name} to LocalStack S3...")
        
        try:
            # Note: Ensure 'sftp-mock-bucket' exists in your ministack instance
            s3_client.upload_file(file_path, 'sftp-mock-bucket', file_name)
            print(f"[SUCCESS] Uploaded {file_name} to S3 bucket.")
        except Exception as e:
            print(f"[ERROR] S3 upload failed: {e}")

if __name__ == "__main__":
    event_handler = SFTPToS3Handler()
    observer = Observer(timeout=0.5)
    
    watch_path = "/home/sftpuser/upload"
    os.makedirs(watch_path, exist_ok=True)
    
    observer.schedule(event_handler, path=watch_path, recursive=False)
    observer.start()
    
    print(f"[START] Monitoring {watch_path} using endpoint {ENDPOINT_URL}...")
    try:
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        observer.stop()
    observer.join()
