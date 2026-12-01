#!/bin/sh
# Production release: no demo seed, no preview credentials, no forced schema reset.
set -eu
node scripts/verify-production-owner.cjs
node scripts/prepare-auth-schema.cjs
node node_modules/prisma/build/index.js db push --skip-generate
node scripts/configure-single-teacher.cjs
node scripts/verify-production-owner.cjs --after
node prisma/seed-python.js --startup
node scripts/pause-cpp-course.cjs
exec node node_modules/next/dist/bin/next start -H 0.0.0.0
