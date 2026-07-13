#!/usr/bin/env bash
# Nightly Postgres backup. Requires pg_dump on PATH and DATABASE_URL set.
# Uploads are NOT wired to any cloud provider by default — add your
# aws s3 cp / gsutil cp / rclone command at the bottom once you pick one.

set -euo pipefail

TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="./backups"
mkdir -p "$BACKUP_DIR"

FILE="$BACKUP_DIR/stakedx_${TIMESTAMP}.sql.gz"

echo "Backing up database to $FILE ..."
pg_dump "$DATABASE_URL" | gzip > "$FILE"

# Keep only the last 14 local backups
ls -1t "$BACKUP_DIR"/*.sql.gz 2>/dev/null | tail -n +15 | xargs -r rm --

echo "Backup complete: $FILE"

# Example (uncomment and configure):
# aws s3 cp "$FILE" s3://your-bucket/stakedx-backups/
