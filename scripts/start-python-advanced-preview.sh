#!/bin/sh
set -eu

node -e 'require("./prisma/seed-python-advanced").assertPreviewDatabase(process.env); if (!require("./src/lib/session-secret.cjs").sessionSecret()) throw new Error("Configure a dedicated JWT_SECRET");'
node node_modules/prisma/build/index.js db push --skip-generate
# Seed the existing curriculum only on a newly initialized preview database.
if node -e 'const {PrismaClient}=require("@prisma/client"); const db=new PrismaClient(); db.course.count().then(count=>{process.exitCode=count===0?0:10},()=>{process.exitCode=1}).finally(()=>db.$disconnect())'; then
  node prisma/seed.js
else
  status=$?
  if [ "$status" -ne 10 ]; then exit "$status"; fi
fi
node prisma/seed-python-advanced.js --preview
exec sh scripts/start-render-production.sh
