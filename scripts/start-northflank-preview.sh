#!/bin/sh
set -eu

node scripts/northflank-preview-database.cjs
node -e 'if ((process.env.JWT_SECRET || "").trim().length < 32) throw Error("Set a dedicated JWT_SECRET for this preview");'
node scripts/prepare-auth-schema.cjs
node node_modules/prisma/build/index.js db push --skip-generate
node prisma/seed.js --northflank-preview
node scripts/configure-single-teacher.cjs
node prisma/seed-stepik.js --activate
exec node node_modules/next/dist/bin/next start -H 0.0.0.0
