#!/bin/sh
set -eu
node -e 'require("./scripts/import-stepik.cjs").assertPreviewDatabase(process.env); if(process.env.ILMHONA_BROWSER_PREVIEW !== "272786" || !process.env.OOP_PREVIEW_PASSWORD || !require("./src/lib/session-secret.cjs").sessionSecret()) throw Error("Missing preview configuration")'
# Verify the pre-provisioned private bundle before any schema or curriculum write.
node scripts/load-oop-preview.cjs --verify
node node_modules/prisma/build/index.js db push --skip-generate
sh scripts/migrate-student-features.sh
node prisma/seed-stepik.js --publish-study
node prisma/seed-python-advanced.js --preview
node scripts/load-oop-preview.cjs
exec node scripts/serve-oop-preview.cjs
