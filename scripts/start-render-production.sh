#!/bin/sh
set -eu

node node_modules/prisma/build/index.js db execute --schema prisma/schema.prisma --file prisma/sql/auth-rate-limit.sql
node prisma/seed-stepik.js --publish-study
exec node node_modules/next/dist/bin/next start -H 0.0.0.0
