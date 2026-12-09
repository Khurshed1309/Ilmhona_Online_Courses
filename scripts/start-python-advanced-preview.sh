#!/bin/sh
set -eu

node -e 'require("./prisma/seed-python-advanced").assertPreviewDatabase(process.env); if (!require("./src/lib/session-secret.cjs").sessionSecret()) throw new Error("Configure a dedicated JWT_SECRET");'
node node_modules/prisma/build/index.js db push --skip-generate
# Initialize only the two curricula needed by this preview. No demo accounts.
sh scripts/migrate-student-features.sh
node prisma/seed-python-advanced.js --preview
exec sh scripts/start-render-production.sh
