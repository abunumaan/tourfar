#!/usr/bin/env bash
set -Eeuo pipefail
: "${RESTORE_TARGET_DATABASE_URL:?Set RESTORE_TARGET_DATABASE_URL to a separate restore-test database}"
: "${BACKUP_FILE:?Set BACKUP_FILE to an existing .dump file}"
if [[ "${CONFIRM_RESTORE:-}" != "YES_I_UNDERSTAND_THIS_REPLACES_THE_TARGET" ]]; then
  echo 'Refusing restore. Set CONFIRM_RESTORE=YES_I_UNDERSTAND_THIS_REPLACES_THE_TARGET to continue.' >&2
  exit 2
fi
[[ -f "$BACKUP_FILE" ]] || { echo "Backup not found: $BACKUP_FILE" >&2; exit 2; }
if [[ -f "$BACKUP_FILE.sha256" ]]; then (cd "$(dirname "$BACKUP_FILE")" && sha256sum -c "$(basename "$BACKUP_FILE").sha256"); fi
pg_restore --clean --if-exists --no-owner --no-acl --dbname="$RESTORE_TARGET_DATABASE_URL" "$BACKUP_FILE"
echo 'Restore completed. Run the documented row-count and application smoke checks before accepting this restore.'
