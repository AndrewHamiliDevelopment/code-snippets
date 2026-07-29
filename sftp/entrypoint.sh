#!/bin/bash

# 1. Start your Python background script in the foreground/background loop safely

python3 -u /scripts/sync-to-ministack.py > /proc/1/fd/1 2>&1 &

# 2. Execute the original SFTP container entrypoint script 
# This passes down your docker-compose arguments (username:password etc.)
exec /entrypoint "$@"