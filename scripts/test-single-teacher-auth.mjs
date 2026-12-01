import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import setup from './configure-single-teacher.cjs';
const { configureSingleTeacher } = setup;

const origin = new URL(process.env.STEP_PROGRESS_TEST_ORIGIN ?? 'http://127.0.0.1:3100');
const local = ['127.0.0.1','localhost'];
assert(local.includes(origin.hostname) && origin.protocol === 'http:' && !origin.username && !origin.password);
const urls = ['DATABASE_URL','DATABASE_URL_UNPOOLED'].map(key => new URL(process.env[key]));
assert(urls.every(url => local.includes(url.hostname) && ['postgres:', 'postgresql:'].includes(url.protocol)));
assert.equal(urls[0].host + urls[0].pathname, urls[1].host + urls[1].pathname);
const db = new PrismaClient();
const suffix = randomBytes(6).toString('hex');
const password = randomBytes(18).toString('hex');
const ids = [];
let ownerId, groupId;
async function call(path, status, { cookie, body, method } = {}) {
  const res = await fetch(new URL(path, origin), { method: method ?? (body ? 'POST' : 'GET'), headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  assert.equal(res.status, status, path);
  return { json: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] };
}
async function fixture(role, prefix) {
  const user = await db.user.create({ data: { login: prefix + '-' + suffix, name: prefix, role, passwordHash: await bcrypt.hash(password, 8) } });
  ids.push(user.id); return user;
}
try {
  assert.equal(await db.platformOwner.count(), 0);
  // Exercise the actual migration in a rollback-only transaction. No existing fixture is changed.
  const rollback = new Error('rollback migration verification');
  await assert.rejects(db.$transaction(async tx => {
    const facade = { $transaction: fn => fn(tx) };
    const hash = await bcrypt.hash(password, 8);
    const previousTeacher = await tx.user.create({ data: { email: 'old-owner-' + suffix + '@example.test', name: 'Old owner', role: 'TEACHER', passwordHash: hash } });
    const historical = await tx.user.create({ data: { email: 'legacy-' + suffix + '@example.test', name: 'Legacy', role: 'STUDENT', passwordHash: hash } });
    const second = await tx.user.create({ data: { email: 'legacy-' + suffix + '@example.org', name: 'Legacy 2', role: 'STUDENT', passwordHash: hash } });
    const without = await configureSingleTeacher(facade, {});
    assert.equal(without.ownerConfigured, false);
    assert.equal(await tx.platformOwner.count(), 0);
    const previous = await tx.user.findUnique({ where: { id: historical.id } });
    assert(previous.login && previous.passwordHash === hash);
    assert.notEqual(previous.login, (await tx.user.findUnique({ where: { id: second.id } })).login);
    const ownerLogin = 'verified-' + suffix;
    const env = { ILMHONA_OWNER_LOGIN: ownerLogin, ILMHONA_OWNER_PASSWORD: password, ILMHONA_OWNER_USER_ID: previousTeacher.id };
    assert.equal((await configureSingleTeacher(facade, env)).ownerConfigured, true);
    assert.equal((await tx.platformOwner.findUnique({ where: { id: 'owner' } })).userId, previousTeacher.id);
    const preserved = await tx.user.findUnique({ where: { id: historical.id } });
    assert.equal(preserved.id, historical.id);
    assert.equal(preserved.login, previous.login);
    assert.equal(preserved.passwordHash, hash);
    assert(preserved.groupId);
    assert.equal((await tx.group.findUnique({ where: { id: preserved.groupId } })).teacherId, previousTeacher.id);
    const ownerHash = (await tx.user.findUnique({ where: { id: previousTeacher.id } })).passwordHash;
    await configureSingleTeacher(facade, { ...env, ILMHONA_OWNER_PASSWORD: randomBytes(18).toString('hex') });
    assert.equal((await tx.user.findUnique({ where: { id: previousTeacher.id } })).passwordHash, ownerHash, 'Startup must not reset an established password');
    throw rollback;
  }, { timeout: 180_000 }), error => error === rollback);
  assert.equal(await db.platformOwner.count(), 0);
  const owner = await fixture('TEACHER','owner'); ownerId = owner.id;
  await db.platformOwner.create({ data: { id: 'owner', userId: owner.id } });
  const group = await db.group.create({ data: { name: 'Auth test', code: 'AUTH-' + suffix, teacherId: owner.id } }); groupId = group.id;
  const other = await fixture('TEACHER','other');
  await call('/api/auth/login', 401, { body: { login: other.login, password } });
  const { cookie: ownerCookie } = await call('/api/auth/login', 200, { body: { login: owner.login, password } });
  const login = 'student-' + suffix;
  await call('/api/auth/register', 403, { body: { name: 'Bad role', login, password, role: 'TEACHER' } });
  await call('/api/auth/register', 403, { body: { name: 'Bad role', login, password, role: 'ADMIN' } });
  await call('/api/auth/register', 400, { body: { name: 'Invalid', login: 'a@b.c', password } });
  const registered = await call('/api/auth/register', 200, { body: { name: 'Ученик', login: login.toUpperCase(), password, groupId: 'not-allowed' } });
  const studentId = registered.json.user.id; ids.push(studentId);
  const student = await db.user.findUnique({ where: { id: studentId } });
  assert.deepEqual([student.login, student.role, student.email, student.groupId], [login, 'STUDENT', null, group.id]);
  await call('/api/auth/register', 409, { body: { name: 'Duplicate', login, password } });
  await call('/api/teacher/students', 403, { cookie: registered.cookie });
  await call('/api/student/group', 410, { cookie: registered.cookie, body: { code: 'obsolete' } });
  const roster = await call('/api/teacher/students', 200, { cookie: ownerCookie });
  assert(roster.json.students.some(item => item.id === studentId && item.login === login));
  const endpoint = '/api/teacher/students/' + studentId;
  await call(endpoint, 403, { method: 'PATCH', cookie: registered.cookie, body: { action: 'block' } });
  await call(endpoint, 200, { method: 'PATCH', cookie: ownerCookie, body: { action: 'block' } });
  assert.equal((await call('/api/auth/me', 200, { cookie: registered.cookie })).json.user, null);
  await call('/api/auth/login', 401, { body: { login, password } });
  await call(endpoint, 200, { method: 'PATCH', cookie: ownerCookie, body: { action: 'unblock' } });
  const { cookie: beforeReset } = await call('/api/auth/login', 200, { body: { login, password } });
  const reset = await call(endpoint, 200, { method: 'PATCH', cookie: ownerCookie, body: { action: 'reset-password' } });
  assert(reset.json.temporaryPassword.length >= 16);
  assert.equal((await call('/api/auth/me', 200, { cookie: beforeReset })).json.user, null);
  await call('/api/auth/login', 401, { body: { login, password } });
  const { cookie: afterReset } = await call('/api/auth/login', 200, { body: { login, password: reset.json.temporaryPassword } });
  const next = randomBytes(18).toString('hex');
  await call('/api/auth/change-password', 200, { cookie: afterReset, body: { currentPassword: reset.json.temporaryPassword, newPassword: next } });
  await call('/api/auth/login', 200, { body: { login, password: next } });
  for(let index=0;index<12;index++) await call('/api/auth/login',401,{body:{login,password:'wrong-password'}});
  await call('/api/auth/login',429,{body:{login,password:next}});
  const legacy = await db.user.create({ data: { email: 'legacy-' + suffix + '@example.test', name: 'Legacy', role: 'STUDENT', passwordHash: await bcrypt.hash(password, 8), groupId } });
  ids.push(legacy.id);
  const legacyLogin = await call('/api/auth/login', 200, { body: { login: legacy.email, password } });
  assert.equal(legacyLogin.json.user.id, legacy.id);
  await call('/api/teacher/students/' + ownerId, 404, { method: 'PATCH', cookie: ownerCookie, body: { action: 'block' } });
  console.log('Verified username registration, single privileged owner, automatic enrollment, legacy login, rate limits, reset, blocking and session revocation.');
} finally {
  if (ownerId) await db.platformOwner.deleteMany({ where: { userId: ownerId } });
  await db.user.deleteMany({ where: { id: { in: ids.filter(id => id !== ownerId) } } });
  if (groupId) await db.group.deleteMany({ where: { id: groupId } });
  if (ownerId) await db.user.deleteMany({ where: { id: ownerId } });
  await db.$disconnect();
}
