#!/bin/sh
set -eu

# Reject a deployment with unusable auth before applying migrations or becoming live.
node -e 'if (!require("./src/lib/session-secret.cjs").sessionSecret()) { console.error("Configure a private JWT_SECRET before starting Ilmhona"); process.exit(1); }'

# The service can use a least-privilege role after a separate deployment job.
: "${DATABASE_URL:?Configure DATABASE_URL before starting Ilmhona}"
if [ "${ILMHONA_SKIP_STARTUP_MIGRATIONS:-}" = "1" ]; then
  if [ "${ILMHONA_MIGRATE_ONLY:-}" = "1" ]; then
    echo "Choose one Ilmhona database startup mode." >&2
    exit 1
  fi
else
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
fi
if [ "${ILMHONA_MIGRATE_ONLY:-}" = "1" ]; then exit 0; fi
exec node node_modules/next/dist/bin/next start -H "${ILMHONA_BIND_HOST:-0.0.0.0}"
