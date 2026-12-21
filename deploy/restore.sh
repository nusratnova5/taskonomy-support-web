#!/bin/sh
# restore.sh db-....dump [files-....tar.gz]   Replaces what is in DATABASE_URL.
set -eu
: "${DATABASE_URL:?}"
dump="${1:?Usage: restore.sh db.dump [files.tar.gz]}"
[ -s "$dump" ] || { echo "No such backup: $dump" >&2; exit 1; }

sql=$(mktemp)
trap 'rm -f "$sql"' EXIT
# Emptied first, so tables added since the backup do not get in the way.
printf '%s\n' 'drop schema if exists drizzle cascade;' 'drop schema if exists public cascade;' 'create schema public;' > "$sql"
pg_restore --no-owner --file=- "$dump" >> "$sql"

# All or nothing: a failure leaves the database as it was.
psql --quiet --no-psqlrc --single-transaction --set=ON_ERROR_STOP=1 --dbname="$DATABASE_URL" --file="$sql" > /dev/null

if [ -n "${2:-}" ]; then
  : "${FILES_DIR:?}"
  tar -xzf "$2" -C "$FILES_DIR"
fi
echo "Restored $dump"
