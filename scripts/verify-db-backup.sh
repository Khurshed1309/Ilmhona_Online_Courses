#!/bin/sh
# Configure libpq services without putting passwords in command-line arguments.
set -eu
: "${SOURCE_PGSERVICE:?Set the source service in pg_service.conf}"
: "${RESTORE_PGSERVICE:?Set a distinct empty restore database service}"
: "${BACKUP_DIR:?Set a private backup directory outside the repository}"
umask 077
test "$SOURCE_PGSERVICE" != "$RESTORE_PGSERVICE"
cd "$BACKUP_DIR"
dir=$(mktemp -d ./ilmhona-backup.XXXXXXXX)
# The destination must be a dedicated empty DB. Never clean it before restoring.
empty=$(PGSERVICE="$RESTORE_PGSERVICE" psql -XAt -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname NOT LIKE 'pg_%' AND n.nspname<>'information_schema' AND c.relkind IN ('r','p','v','m','S','f')")
test "$empty" = 0
PGSERVICE="$SOURCE_PGSERVICE" pg_dump --format=custom --file="$dir/database.dump"
PGSERVICE="$RESTORE_PGSERVICE" pg_restore --dbname="service=$RESTORE_PGSERVICE" --single-transaction --exit-on-error --no-owner --no-privileges "$dir/database.dump"
PGSERVICE="$RESTORE_PGSERVICE" psql -XAt -v ON_ERROR_STOP=1 -c 'SELECT COUNT(*) FROM "User"' > "$dir/restored-user-count"
sha256sum "$dir/database.dump" > "$dir/database.sha256"
echo "Verified restore. Private archive: $dir/database.dump"
