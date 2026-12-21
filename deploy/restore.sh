#!/bin/sh
# restore.sh db-....dump [files-....tar.gz]   Replaces what is in DATABASE_URL.
set -eu
: "${DATABASE_URL:?}"
dump="${1:?Usage: restore.sh db.dump [files.tar.gz]}"
[ -s "$dump" ] || { echo "No such backup: $dump" >&2; exit 1; }

# All or nothing: a failure leaves the database as it was.
pg_restore --clean --if-exists --no-owner --exit-on-error --single-transaction --dbname="$DATABASE_URL" "$dump"

if [ -n "${2:-}" ]; then
  : "${FILES_DIR:?}"
  tar -xzf "$2" -C "$FILES_DIR"
fi
echo "Restored $dump"
