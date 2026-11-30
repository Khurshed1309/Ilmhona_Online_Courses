#!/bin/sh
set -eu

node scripts/render-preview-database.cjs
node scripts/prepare-auth-schema.cjs
node node_modules/prisma/build/index.js db push --skip-generate
node prisma/seed.js --render-preview
node scripts/render-preview-review-accounts.cjs
node prisma/seed-stepik.js --activate
node scripts/pause-cpp-course.cjs
node scripts/audit-learning-branding.cjs --database
exec node node_modules/next/dist/bin/next start -H 0.0.0.0
