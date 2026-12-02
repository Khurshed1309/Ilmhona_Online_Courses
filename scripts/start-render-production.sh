#!/bin/sh
set -eu

# Reject a deployment with unusable auth before applying migrations or becoming live.
node -e 'if (!require("./src/lib/session-secret.cjs").sessionSecret()) { console.error("Configure a private JWT_SECRET before starting Ilmhona"); process.exit(1); }'

node node_modules/prisma/build/index.js db execute --schema prisma/schema.prisma --file prisma/sql/auth-rate-limit.sql
node prisma/seed-stepik.js --publish-study
exec node node_modules/next/dist/bin/next start -H 0.0.0.0
