import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const origin = new URL(process.env.AUTH_ORIGIN);
assert(['localhost', '127.0.0.1'].includes(origin.hostname) && process.env.AUTH_PROVIDER_FIXTURE === '1');
assert.match(process.env.DATABASE_URL || '', /^postgresql:\/\/[^@]+@(localhost|127\.0\.0\.1):/);
assert.equal(process.env.DATABASE_URL, process.env.DATABASE_URL_UNPOOLED);
const db = new PrismaClient();
const oldPassword = 'old-test-password';
const password = 'new-test-password';
const tag = randomUUID().slice(0, 12);
const address = key => key + '+' + tag + '@example.test';
const mailbox = process.env.AUTH_FIXTURE_MAILBOX;
const flowFile = process.env.AUTH_FIXTURE_FLOWS;
const storedFlows = {};

class Browser {
  cookies = new Map();
  async request(path, body, expected = 200, headers = {}) {
    const response = await fetch(new URL(path, origin), {
      redirect:'manual', method:body ? 'POST' : 'GET',
      headers: { ...headers, cookie: [...this.cookies].map(([key, value]) => key+'='+value).join('; '),
        ...(body ? {'Content-Type':'application/json'} : {}) },
      body: body && JSON.stringify(body),
    });
    for (const cookie of response.headers.getSetCookie()) {
      const [name, ...value] = cookie.split(';', 1)[0].split('=');
      if (value.join('=')) this.cookies.set(name, value.join('='));
      else this.cookies.delete(name);
    }
    assert.equal(response.status, expected, path + ' ' + (response.status === expected ? '' : await response.clone().text()));
    return response;
  }
  post(endpoint, body, expected, headers) {
    return this.request('/api/auth/' + endpoint, body, expected, headers).then(r => r.json());
  }
  me() { return this.request('/api/auth/me').then(r => r.json()).then(r => r.user); }
}
async function mail(email, regex) {
  for (let i=0; i<40; i++) {
    let messages = [];
    try { messages = readFileSync(mailbox,'utf8').trim().split('\n').filter(Boolean).map(line => JSON.parse(line)); } catch {}
    const match = messages.filter(item => item.email === email).at(-1)?.text.match(regex);
    if (match) return match[1];
    await new Promise(resolve => setTimeout(resolve,100));
  }
  throw new Error('Expected provider delivery was not recorded');
}
async function oauth(browser, identity, rejected = false) {
  const started = await browser.request('/api/auth/google/start', undefined, 307);
  const url = new URL(started.headers.get('location'));
  const query = url.searchParams;
  assert.equal(query.get('code_challenge_method'), 'S256');
  assert.equal(query.get('response_type'), 'code');
  const code = randomUUID();
  storedFlows[code] = { ...identity, challenge:query.get('code_challenge'), nonce:query.get('nonce') };
  writeFileSync(flowFile, JSON.stringify(storedFlows), { mode:0o600 });
  const state = identity.badState ? 'wrong' : query.get('state');
  const result = await browser.request('/api/auth/google/callback?code='+code+'&state='+state, undefined, 307);
  const location = result.headers.get('location');
  if (rejected) assert.match(location, /login\?google=failed$/);
  return location;
}

try {
  const browser = new Browser();
  const stranger = new Browser();
  const email = address('new');
  await browser.post('register', { action:'send', email, role:'TEACHER' }, 403);
  await browser.post('register', { action:'send', email }, 403, { origin:'https://example.test' });
  await browser.post('register', { action:'send', email });
  assert.equal(await db.user.count({ where:{email} }), 0);
  await stranger.post('register', { action:'send', email }, 429);
  const code = await mail(email, /\n(\d{6})\n/);
  const wrong = code === '000000' ? '111111' : '000000';
  const finish = { action:'confirm', name:'Ученик', password };
  await stranger.post('register', { ...finish, code }, 400);
  for (let round=0; round<5; round++) await browser.post('register', { ...finish, code:wrong }, 400);
  await browser.post('register', { ...finish, code }, 400);
  const corrected = address('corrected');
  await browser.post('register', { action:'send', email:corrected });
  const correctedCode = await mail(corrected, /\n(\d{6})\n/);
  const challengeId = browser.cookies.get('ilmhona_auth_challenge');
  const challenge = await db.authChallenge.findUniqueOrThrow({ where:{ id:challengeId } });
  assert.equal(challenge.email, corrected);
  assert.equal(challenge.attempts, 0);
  assert.ok(challenge.expiresAt.getTime() > Date.now());
  assert.equal(challenge.digest, createHmac('sha256', process.env.JWT_SECRET)
    .update(JSON.stringify([challengeId, correctedCode])).digest('hex'));
  stranger.cookies = new Map(browser.cookies);
  await browser.post('register', { ...finish, code:correctedCode });
  await stranger.post('register', { ...finish, code:correctedCode }, 400);
  const created = await browser.me();
  assert.deepEqual([created.email, created.role, Boolean(created.emailVerifiedAt)], [corrected, 'STUDENT', true]);
  await browser.post('teacher-approval', { email: corrected, password }, 403);
  assert.deepEqual(await browser.post('password', { action:'send', email:corrected }), await stranger.post('password', { action:'send', email }));
  const token = await mail(corrected, /#([\w-]{43})/);
  await stranger.post('password', { action:'confirm', token, password:oldPassword });
  assert.equal(await browser.me(), null);
  await stranger.post('password', { action:'confirm', token, password }, 400);
  await browser.post('login', { email:corrected, password }, 401);
  await browser.post('login', { email:corrected, password:oldPassword });

  const legacy = await db.user.create({ data:{ email:address('legacy'), name:'Legacy', role:'TEACHER', passwordHash:await bcrypt.hash(password,10) } });
  await stranger.post('login', { email:legacy.email, password });
  assert.equal((await stranger.me()).emailVerifiedAt, null);
  const fixed = address('fixed');
  await stranger.post('email', { action:'send', email:fixed, password:oldPassword }, 401);
  await stranger.post('email', { action:'send', email:fixed, password });
  await stranger.post('email', { action:'confirm', code:await mail(fixed, /\n(\d{6})\n/) });
  assert.deepEqual([(await stranger.me()).id, (await stranger.me()).role, (await stranger.me()).email], [legacy.id, 'TEACHER', fixed]);

  const identity = { subject:'fixture-'+tag, email:'fixture+'+tag+'@gmail.com' };
  for (const invalid of [{ badSignature:true }, { wrongNonce:true }, { badState:true }, { expired:true }, { audience:'invalid' }, { issuer:'https://example.test' }]) {
    await oauth(new Browser(), { ...identity, ...invalid }, true);
  }
  const google = new Browser();
  assert.match(await oauth(google, identity), /google-account$/);
  assert.equal(await google.me(), null);
  await google.post('google/finish', { action:'create' });
  assert.equal((await google.me()).profilePending, true);
  await google.post('profile', { name:'Новый ученик' });
  assert.match(await oauth(google, { ...identity, email:address('different') }), /student\/dashboard$/);
  assert.equal((await google.me()).email, identity.email);
  const extraIdentity = { subject:'extra-'+tag, email:address('extra') };
  const extra = new Browser();
  await oauth(extra, extraIdentity);
  await extra.post('google/finish', { action:'create', code:'000000' }, 400);
  await extra.post('google/finish', { action:'send' });
  await extra.post('google/finish', { action:'create', code:await mail(extraIdentity.email, /\n(\d{6})\n/) });
  assert.equal((await extra.me()).email, extraIdentity.email);
  const linker = new Browser();
  await oauth(linker, { subject:'link-'+tag, email:corrected });
  await linker.post('google/finish', { action:'create' }, 409);
  await linker.post('google/finish', { action:'link', password }, 401);
  assert.equal(await linker.me(), null);
  // Use another confirmed non-Google address so the per-mailbox cooldown does not delay the fixture.
  const linkEmail = address('link-existing');
  const account = await db.user.create({ data: { email:linkEmail, name:'Existing user',
    emailVerifiedAt:new Date(), passwordHash:await bcrypt.hash(oldPassword, 10) } });
  await oauth(linker, { subject:'second-link-'+tag, email:linkEmail });
  await linker.post('google/finish', { action:'send' });
  await linker.post('google/finish', { action:'link', password:oldPassword, code:await mail(linkEmail, /\n(\d{6})\n/) });
  assert.equal((await linker.me()).id, account.id);
  console.log('Registration, cooldown, 5 attempts, code replay, address correction, roles, legacy migration, private reset, revocation, Google signature/issuer/audience/expiry/state/nonce/PKCE, extra confirmation and password linking passed.');
} finally {
  await db.user.deleteMany({ where:{ email:{contains:tag} } });
  await db.$disconnect();
}
