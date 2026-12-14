const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { gunzipSync } = require('node:zlib');
const { PrismaClient } = require('@prisma/client');
const { importRevision, assertPreviewDatabase } = require('./import-stepik.cjs');
const config = require('../src/data/stepik-272786/import.json');

// The reviewed bundle is provisioned in the private preview database before
// deploying the test site. The pinned digest also prevents partial uploads.
async function readBundle(db) {
  assertPreviewDatabase(process.env);
  assert.equal(process.env.ILMHONA_BROWSER_PREVIEW, String(config.id));
  const digest = process.env.OOP_PREVIEW_BUNDLE_SHA;
  assert.match(digest || '', /^[a-f0-9]{64}$/);
  const chunks = await db.$queryRaw`SELECT part, payload FROM ilmhona_grading.oop_preview_bundle WHERE sha = ${digest} ORDER BY part`;
  chunks.forEach((row, i) => assert.equal(row.part, i));
  const bytes = Buffer.from(chunks.map(c => c.payload).join(''), 'base64');
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
  const { captureDigest, revision } = JSON.parse(gunzipSync(bytes));
  assert.equal(captureDigest, config.captureDigest);
  return revision;
}

async function load(db) {
  return importRevision(db, config, await readBundle(db), true);
}
if (require.main === module) {
  const db = new PrismaClient();
  const action = process.argv[2];
  assert.ok(action === undefined || action === '--verify');
  (action === '--verify' ? readBundle(db) : load(db)).catch(() => { console.error('Could not load the reviewed OOP bundle'); process.exitCode = 1; })
    .finally(() => db.$disconnect());
}
module.exports = { load };
