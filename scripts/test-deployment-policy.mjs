import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import test from 'node:test';
import config from '../next.config.mjs';
import secret from '../src/lib/session-secret.cjs';

test('startup rejects short secrets', () => {
  const previous = process.env.JWT_SECRET;
  try {
    for (const value of ['', 'xyz', ' '.repeat(64)]) {
      process.env.JWT_SECRET = value;
      assert.equal(secret.sessionSecret(), undefined);
    }
    const valid = randomBytes(32).toString('hex');
    process.env.JWT_SECRET = valid;
    assert.equal(secret.sessionSecret(), valid);
  } finally {
    if (previous === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previous;
  }
});

test('deployment rejects shared caching and excludes sensitive build inputs', async () => {
  const headers = await config.headers();
  for (const area of [':area(teacher|account)', ':personal(progress|attempts|rating|assignments|dashboard)']) {
    assert(headers.find(row => row.source.includes(area))?.headers
      .some(item => item.key === 'Cache-Control' && item.value === 'private, no-store'));
  }
  const global = headers.find(row => row.source === '/:path*').headers;
  assert(global.some(h => h.key === 'Content-Security-Policy' && h.value.includes("form-action 'self'")));
  assert(global.some(h => h.key === 'Permissions-Policy' && h.value.includes('camera=()')));
  const dockerfile = readFileSync(new URL('../Dockerfile', import.meta.url), 'utf8');
  assert.match(dockerfile, /^USER node$/m);
  const ignore = readFileSync(new URL('../.dockerignore', import.meta.url), 'utf8');
  for (const line of ['.env', '.env.*', '**/*.db', '**/*.dump', '**/*.pem']) {
    assert(ignore.split('\n').includes(line), line);
  }
});
