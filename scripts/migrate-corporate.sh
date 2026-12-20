#!/bin/sh
set -eu
export DATABASE_URL_UNPOOLED="${DATABASE_URL:?Use the dedicated corporate migration connection}"
for migration in auth-rate-limit single-teacher-schema study-activity student-rewards reward-revocation study-groups course-studio; do
  node node_modules/prisma/build/index.js db execute --schema prisma/schema.prisma --file "prisma/sql/$migration.sql"
done
