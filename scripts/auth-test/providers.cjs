// Preload only in a disposable test server. No provider calls leave the process.
const assert = require('node:assert/strict');
const { generateKeyPairSync, createHash } = require('node:crypto');
const { appendFileSync, readFileSync } = require('node:fs');
const jwt = require('jsonwebtoken');

assert.equal(process.env.AUTH_PROVIDER_FIXTURE, '1');
assert.match(process.env.DATABASE_URL || '', /^postgresql:\/\/[^@]+@(localhost|127\.0\.0\.1):/);
const mailbox = process.env.AUTH_FIXTURE_MAILBOX;
const flows = process.env.AUTH_FIXTURE_FLOWS;
const fixture = generateKeyPairSync('rsa', { modulusLength: 2048 });
const alternate = generateKeyPairSync('rsa', { modulusLength: 2048 });
const fetchOriginal = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const target = new URL(typeof input === 'string' ? input : input instanceof URL ? input : input.url);
  if (target.href === 'https://api.resend.com/emails') {
    const message = JSON.parse(init.body);
    assert.equal(init.headers.Authorization, 'Bearer fixture');
    assert.match(message.html, /Ilmhona/);
    appendFileSync(mailbox, JSON.stringify({ email: message.to[0], text: message.text }) + '\n', { mode: 0o600 });
    return Response.json({ id: 'test-mail' });
  }
  if (target.hostname === 'www.googleapis.com' && target.pathname === '/oauth2/v1/certs') {
    return Response.json({ fixture: fixture.publicKey.export({ type:'spki', format:'pem' }) }, { headers: { 'cache-control': 'max-age=60' } });
  }
  if (target.hostname === 'www.googleapis.com' && target.pathname === '/oauth2/v3/certs') {
    const key = fixture.publicKey.export({ format:'jwk' });
    return Response.json({ keys: [{ ...key, kid:'fixture', alg:'RS256', use:'sig' }] });
  }
  if (target.href === 'https://oauth2.googleapis.com/token') {
    const body = new URLSearchParams(init.body);
    const flow = JSON.parse(readFileSync(flows, 'utf8'))[body.get('code')];
    if (!flow) return Response.json({}, { status:400 });
    assert.equal(body.get('client_secret'), 'fixture-secret');
    assert.equal(body.get('redirect_uri'), process.env.AUTH_ORIGIN + '/api/auth/google/callback');
    assert.equal(createHash('sha256').update(body.get('code_verifier')).digest('base64url'), flow.challenge);
    const token = jwt.sign({ nonce: flow.wrongNonce ? 'other' : flow.nonce, email: flow.email,
      email_verified: true, name:'Ученик', ...(flow.hd ? { hd:flow.hd } : {}) },
      flow.badSignature ? alternate.privateKey : fixture.privateKey, {
        algorithm:'RS256', keyid:'fixture', subject:flow.subject, audience:flow.audience || 'fixture-google',
        issuer:flow.issuer || 'https://accounts.google.com', expiresIn:flow.expired ? -1 : 300,
      });
    return Response.json({ id_token: token });
  }
  return fetchOriginal(input, init);
};
