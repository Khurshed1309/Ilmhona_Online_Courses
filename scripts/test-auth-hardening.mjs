// Run with a production build, locally, against its disposable PostgreSQL database.
import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const origin = new URL(process.env.ILMHONA_TEST_URL ?? 'http://127.0.0.1:3000');
const local = ['localhost', '127.0.0.1'];
assert(local.includes(origin.hostname) && origin.protocol === 'http:' && !origin.username && !origin.password);
const urls = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'].map(name => new URL(process.env[name]));
assert(urls.every(url => local.includes(url.hostname) && url.protocol === 'postgresql:'), 'Use a disposable local database');
assert.equal(urls[0].host + urls[0].pathname, urls[1].host + urls[1].pathname);

const db = new PrismaClient();
const nonce = randomBytes(12).toString('hex');
const email = `signup-${nonce}@example.test`;
const absent = `absent-${nonce}@example.test`;
const teacherEmail = `teacher-${nonce}@example.test`;
const password = randomBytes(18).toString('hex');
const keyedEmail = address => createHmac('sha256', process.env.JWT_SECRET.trim()).update('login-email\0').update(address).digest('hex');
const legacyEmail = 'teacher@cpp-edu.ru';
const legacyPassword = 'teacher123';
const loginKey = [email, absent, teacherEmail, legacyEmail].map(keyedEmail);
const userIds = [];
let groupId;
let legacyUserId;

async function request(path, { body, cookie } = {}) {
  const response = await fetch(new URL(path, origin), {
    headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    redirect: 'manual',
  });
  return { status: response.status, headers: response.headers, data: await response.json() };
}
const signIn = (address, secret) => request('/api/auth/login', { body: { email: address, password: secret } });

try {
  const registration = { name: 'Registration regression', email, password };
  for (const role of ['TEACHER', 'ADMIN']) {
    const result = await request('/api/auth/register', { body: { ...registration, role } });
    assert.equal(result.status, 403);
    assert.equal(result.headers.get('set-cookie'), null);
  }
  assert.equal(await db.user.findUnique({ where: { email } }), null);

  const teacher = await db.user.create({ data: {
    email: teacherEmail, name: 'Teacher regression', passwordHash: await bcrypt.hash(password, 10), role: 'TEACHER',
  } });
  userIds.push(teacher.id);
  const group = await db.group.create({ data: { code: nonce.toUpperCase(), name: 'Auth regression group', teacherId: teacher.id } });
  groupId = group.id;

  const student = await request('/api/auth/register', { body: { ...registration, inviteCode: nonce } });
  assert.equal(student.status, 200);
  userIds.push(student.data.user.id);
  assert.equal(student.data.user.role, 'STUDENT');
  assert.equal(student.data.user.group.id, groupId);
  assert.match(student.headers.get('set-cookie'), /HttpOnly/i);
  const invitation = await request('/api/auth/login', { body: { email, password } });
  assert.equal(invitation.status, 200);
  const session = await signIn(teacherEmail, password);
  assert.equal(session.status, 200);
  assert.equal(session.data.user.role, 'TEACHER');
  const cookie = session.headers.get('set-cookie').split(';')[0];
  assert.equal((await request('/api/teacher/students', { cookie })).status, 200);

  // Start a fresh window and check that simultaneous requests share the same budget.
  await db.loginAttempt.delete({ where: { key: keyedEmail(email) } });
  const failed = await Promise.all(Array.from({ length: 12 }, (_, i) => signIn(i % 2 ? email : ` ${email.toUpperCase()} `, 'invalid password')));
  assert.equal(failed.filter(result => result.status === 401).length, 8);
  assert.equal(failed.filter(result => result.status === 429).length, 4);
  for (const result of failed.filter(result => result.status === 429)) {
    assert(Number(result.headers.get('retry-after')) > 0);
    assert.equal(result.headers.get('set-cookie'), null);
  }
  assert.equal((await signIn(email, password)).status, 429);
  const unknown = await signIn(absent, 'invalid password');
  assert.equal(unknown.status, 401);
  assert.deepEqual(unknown.data, failed.find(result => result.status === 401).data);
  await db.loginAttempt.update({ where: { key: keyedEmail(email) }, data: { expiresAt: new Date(0) } });
  assert.equal((await signIn(email, password)).status, 200);
  assert.equal((await db.loginAttempt.findUnique({ where: { key: keyedEmail(email) } })).attempts, 1);

  let legacy = await db.user.findUnique({ where: { email: legacyEmail } });
  if (!legacy) {
    legacy = await db.user.create({ data: { email: legacyEmail, name: 'Legacy fixture',
      passwordHash: await bcrypt.hash(legacyPassword, 10), role: 'TEACHER' } });
    legacyUserId = legacy.id;
  }
  assert(await bcrypt.compare(legacyPassword, legacy.passwordHash), 'Use a disposable seed with the default legacy teacher fixture');
  const denied = await signIn(legacyEmail, legacyPassword);
  assert.equal(denied.status, 401);
  assert.equal(denied.headers.get('set-cookie'), null);
  console.log('Auth integration passed: roles, group registration, teacher access, retry limit under concurrency, expiry and legacy demo denial.');
} finally {
  try {
    if (groupId) await db.group.delete({ where: { id: groupId } });
    await db.user.deleteMany({ where: { id: { in: [...userIds, ...(legacyUserId ? [legacyUserId] : [])] } } });
    await db.loginAttempt.deleteMany({ where: { key: { in: loginKey } } });
  } finally {
    await db.$disconnect();
  }
}
