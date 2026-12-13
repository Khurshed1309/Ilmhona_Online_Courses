const assert = require('node:assert/strict');
const { readFileSync, writeFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { gzipSync } = require('node:zlib');
const { buildBrowserRevision } = require('./stepik-browser-revision.cjs');
const config = require('../src/data/stepik-272786/import.json');

const [capture, reviewPath, target] = process.argv.slice(2);
assert.ok(capture && reviewPath && target, 'Usage: pack-oop-preview CAPTURE PRIVATE_REVIEW PRIVATE_BUNDLE');
const review = JSON.parse(readFileSync(reviewPath, 'utf8'));
const revision = buildBrowserRevision(config, readFileSync(capture), review);
const bytes = gzipSync(JSON.stringify({ captureDigest: config.captureDigest, revision }));
writeFileSync(target, bytes, { mode: 0o600, flag: 'wx' });
console.log(createHash('sha256').update(bytes).digest('hex'));
