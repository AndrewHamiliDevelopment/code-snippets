#!/bin/bash
# Start SSH daemon in the background
/usr/sbin/sshd

# Hand off to the original LocalStack entrypoint
exec /usr/local/bin/docker-entrypoint.sh "$@"
