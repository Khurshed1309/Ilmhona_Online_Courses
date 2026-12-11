#!/bin/sh
set -eu
: "${DATABASE_URL:?Configure the target database}"
export DATABASE_URL_UNPOOLED="${DATABASE_URL_UNPOOLED:-$DATABASE_URL}"
for migration in student-rewards reward-revocation study-groups course-studio; do
  node node_modules/prisma/build/index.js db execute --schema prisma/schema.prisma --file "prisma/sql/$migration.sql"
done
