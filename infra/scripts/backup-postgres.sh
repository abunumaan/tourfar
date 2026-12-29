#!/usr/bin/env bash
set -Eeuo pipefail
: "${DATABASE_URL:?Set DATABASE_URL for the database to back up}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$BACKUP_DIR/iqa-${STAMP}.dump"
pg_dump --format=custom --no-owner --no-acl "$DATABASE_URL" --file="$OUT"
sha256sum "$OUT" > "$OUT.sha256"
find "$BACKUP_DIR" -type f -name 'iqa-*.dump' -mtime "+$RETENTION_DAYS" -delete
find "$BACKUP_DIR" -type f -name 'iqa-*.dump.sha256' -mtime "+$RETENTION_DAYS" -delete
printf 'Backup created: %s\nChecksum: %s.sha256\n' "$OUT" "$OUT"
