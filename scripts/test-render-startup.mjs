import assert from 'node:assert/strict';

const origin = 'http://127.0.0.1:3000';
const trustedOrigin = 'https://courses.example.test';

let home;
for (let attempt = 0; attempt < 30; attempt++) {
  home = await fetch(origin + '/').catch(() => null);
  if (home?.ok) break;
  await new Promise(resolve => setTimeout(resolve, 1000));
}
assert.equal(home?.status, 200, 'Public pages start even when PostgreSQL is unreachable');
assert.match(home.headers.get('content-security-policy') ?? '', /script-src-attr 'none'/);
assert.match(home.headers.get('permissions-policy') ?? '', /camera=\(\)/);
assert.equal(home.headers.get('x-powered-by'), null);
await home.body?.cancel();

function login(requestOrigin, body) {
  return fetch(origin + '/api/auth/login', {
    method: 'POST', headers: { origin: requestOrigin, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

assert.equal((await login('https://another.example.test', {})).status, 403);
assert.equal((await login(trustedOrigin, {})).status, 400);
const offlineLogin = await login(trustedOrigin, { login: 'fixture', password: 'fixture-only' });
assert.equal(offlineLogin.status, 503);
assert.match(offlineLogin.headers.get('cache-control') ?? '', /no-store/);
assert.equal((await fetch(origin + '/api/course')).status, 503);
console.log('Render startup without PostgreSQL, security headers, origin check and 503 responses passed.');
