#!/bin/sh
set -eu

# The demo seed is destructive. Allow this launcher only against its own Compose database.
node -e 'const url = new URL(process.env.DATABASE_URL); if (url.hostname !== "db" || url.pathname !== "/ilmhona_preview" || url.username !== "preview" || process.env.DATABASE_URL !== process.env.DATABASE_URL_UNPOOLED) process.exit(1);'
node scripts/prepare-auth-schema.cjs
node node_modules/prisma/build/index.js db push --skip-generate
if node -e 'const { PrismaClient } = require("@prisma/client"); const db = new PrismaClient(); db.course.count().then(count => { process.exitCode = count === 0 ? 0 : 10; }, () => { process.exitCode = 1; }).finally(() => db.$disconnect());'; then
  NODE_ENV=development node prisma/seed.js
else
  status=$?
  if [ "$status" -ne 10 ]; then exit "$status"; fi
fi
node prisma/seed-stepik.js --activate
node scripts/pause-cpp-course.cjs
node scripts/configure-single-teacher.cjs
exec node node_modules/next/dist/bin/next start -H 0.0.0.0
