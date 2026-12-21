#!/bin/sh
# Database and uploaded files into BACKUP_DIR, keeping KEEP_DAYS days.
set -eu
# Backups hold every ticket: readable by the owner only.
umask 077
: "${DATABASE_URL:?}" "${BACKUP_DIR:?}"
KEEP_DAYS="${KEEP_DAYS:-14}"
stamp=$(date -u +%Y%m%d-%H%M%S)
mkdir -p "$BACKUP_DIR"

# Written under another name first, so a half-finished backup never looks complete.
pg_dump --format=custom --file="$BACKUP_DIR/db-$stamp.tmp" "$DATABASE_URL"
mv "$BACKUP_DIR/db-$stamp.tmp" "$BACKUP_DIR/db-$stamp.dump"

if [ -n "${FILES_DIR:-}" ] && [ -d "$FILES_DIR" ]; then
  tar -czf "$BACKUP_DIR/files-$stamp.tmp" -C "$FILES_DIR" .
  mv "$BACKUP_DIR/files-$stamp.tmp" "$BACKUP_DIR/files-$stamp.tar.gz"
fi

find "$BACKUP_DIR" -type f \( -name 'db-*.dump' -o -name 'files-*.tar.gz' \) -mtime "+$KEEP_DAYS" -delete
echo "Backup $stamp done"
