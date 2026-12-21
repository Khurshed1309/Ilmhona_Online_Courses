#!/bin/sh
set -eu

# Reject a deployment with unusable auth before applying migrations or becoming live.
node -e 'if (!require("./src/lib/session-secret.cjs").sessionSecret()) { console.error("Configure a private JWT_SECRET before starting Ilmhona"); process.exit(1); }'

: "${DATABASE_URL:?Configure DATABASE_URL before starting Ilmhona}"
export DATABASE_URL_UNPOOLED="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}"

# An existing Render deployment can keep serving public pages during a database
# outage. Run the normal bootstrap on starts where the database is reachable.
if [ "${ILMHONA_DEPLOYMENT:-}" = render ]; then
  probe_status=0
  timeout -k 2s 12s node scripts/check-render-db.cjs || probe_status=$?
  case "$probe_status" in
    0) ;;
    75|124|137)
      echo '{"event":"render_database_unavailable_at_start"}' >&2
      exec node node_modules/next/dist/bin/next start -H 0.0.0.0
      ;;
    *) exit "$probe_status" ;;
  esac
fi

# Render's database URL is the runtime connection. Prisma's CLI otherwise
# prefers the optional directUrl, which may still be the image placeholder.
DATABASE_URL_UNPOOLED="${DATABASE_URL:?Configure DATABASE_URL before starting Ilmhona}" \
  node node_modules/prisma/build/index.js db execute --schema prisma/schema.prisma --file prisma/sql/auth-rate-limit.sql
DATABASE_URL_UNPOOLED="$DATABASE_URL" \
  node node_modules/prisma/build/index.js db execute --schema prisma/schema.prisma --file prisma/sql/single-teacher-schema.sql
DATABASE_URL_UNPOOLED="$DATABASE_URL" \
  node node_modules/prisma/build/index.js db execute --schema prisma/schema.prisma --file prisma/sql/study-activity.sql
DATABASE_URL_UNPOOLED="$DATABASE_URL" \
  node node_modules/prisma/build/index.js db execute --schema prisma/schema.prisma --file prisma/sql/reward-revocation.sql
if [ "${ILMHONA_SINGLE_TEACHER:-}" = "1" ]; then
  node scripts/configure-single-teacher.cjs
fi
if [ -n "${ILMHONA_NEW_TEACHER_LOGIN:-}" ] || [ -n "${ILMHONA_NEW_TEACHER_PASSWORD:-}" ]; then
  if ! node scripts/provision-teacher.cjs; then
    echo "Teacher provisioning did not complete. See the message above." >&2
  fi
  unset ILMHONA_NEW_TEACHER_PASSWORD
fi
node prisma/seed-stepik.js --publish-study
exec node node_modules/next/dist/bin/next start -H 0.0.0.0
