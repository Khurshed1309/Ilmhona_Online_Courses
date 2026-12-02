#!/bin/sh
set -eu

node prisma/prepare-auth.js
node prisma/seed-stepik.js --publish-study
exec node node_modules/next/dist/bin/next start -H 0.0.0.0
