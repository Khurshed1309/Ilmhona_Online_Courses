import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const origin = new URL(process.env.STEP_PROGRESS_TEST_ORIGIN ?? 'http://127.0.0.1:3100');
const local = ['127.0.0.1', 'localhost'];
const urls = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'].map(key => new URL(process.env[key]));
assert(local.includes(origin.hostname) && origin.protocol === 'http:' && !origin.username && !origin.password);
assert(urls.every(url => local.includes(url.hostname) && ['postgres:', 'postgresql:'].includes(url.protocol)));
assert.equal(urls[0].host + urls[0].pathname, urls[1].host + urls[1].pathname);

const db = new PrismaClient();
const suffix = randomBytes(10).toString('hex');
const email = name => name + '-' + suffix + '@example.test';
const password = randomBytes(20).toString('hex');
const ids = [];
const groups = [];
const session = response => response.headers.getSetCookie()[0]?.split(';')[0];
async function api(path, body, cookie) {
  return fetch(new URL('/api/' + path, origin), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(cookie ? { cookie } : {}), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function teacher(name) {
  const user = await db.user.create({ data: {
    name, email: email(name), role: 'TEACHER', passwordHash: await bcrypt.hash(password, 8),
  } });
  ids.push(user.id);
  const group = await db.group.create({ data: { name, code: (name + suffix).toUpperCase(), teacherId: user.id } });
  groups.push(group.id);
  const login = await api('auth/login', { email: user.email, password });
  assert.equal(login.status, 200);
  assert.match(login.headers.getSetCookie()[0], /HttpOnly/i);
  assert.match(login.headers.getSetCookie()[0], /SameSite=Lax/i);
  return { ...user, group, cookie: session(login) };
}

try {
  const first = await teacher('first');
  const second = await teacher('second');
  for (const role of ['TEACHER', 'ADMIN']) {
    assert.equal((await api('auth/register', { name: 'QA', email: email(role), password, role })).status, 403);
    assert.equal(await db.user.count({ where: { email: email(role) } }), 0);
  }
  const lookup = 'teacher@cpp-edu.ru';
  const demo = await db.user.findUnique({ where: { email: lookup } });
  assert(demo, 'Load the disposable fixture first');
  try {
    await db.user.update({ where: { id: demo.id }, data: { passwordHash: await bcrypt.hash('teacher123', 8) } });
    assert.equal((await api('auth/login', { email: lookup, password: 'teacher123' })).status, 401);
  } finally {
    await db.user.update({ where: { id: demo.id }, data: { passwordHash: demo.passwordHash } });
  }
  const created = await api('auth/register', { name: 'QA learner', login: 'learner-' + suffix, password });
  assert.equal(created.status, 200);
  const { user } = await created.json();
  ids.push(user.id);
  assert.equal(user.role, 'STUDENT');
  assert.equal((await api('student/group', { code: first.group.code }, session(created))).status, 200);
  assert.equal((await api('student/group', { code: second.group.code }, session(created))).status, 409);
  assert.equal((await api('teacher/students', undefined, session(created))).status, 403);
  assert.equal((await api('teacher/students/' + user.id, undefined, first.cookie)).status, 200);
  assert.equal((await api('teacher/students/' + user.id, undefined, second.cookie)).status, 404);
  await db.user.update({ where: { id: user.id }, data: { groupId: second.group.id } });
  const current = await (await api('auth/me', undefined, session(created))).json();
  assert.equal(current.user.groupId, second.group.id);
  const invalid = await (await api('auth/me', undefined, 'cpp_auth_token=invalid')).json();
  assert.equal(invalid.user, null);
  const logout = await api('auth/logout', {}, session(created));
  assert.match(logout.headers.getSetCookie()[0], /^cpp_auth_token=;/);
  for (const [endpoint, count, body, expected] of [
    ['login', 8, { password }, 401],
    ['register', 4, { name: 'QA', password }, 409],
  ]) {
    const login = endpoint + '-' + suffix;
    if (endpoint === 'register') {
      const existing = await db.user.create({ data: { login, name: 'Taken', passwordHash: await bcrypt.hash(password, 8) } });
      ids.push(existing.id);
    }
    const request = index => api('auth/' + endpoint, { ...body, login: index % 2 ? login.toUpperCase() : login });
    const responses = await Promise.all(Array.from({ length: count + 3 }, (_, index) => request(index)));
    assert.equal(responses.filter(r => r.status === expected).length, count);
    assert.equal(responses.filter(r => r.status === 429 && Number(r.headers.get('retry-after')) > 0).length, 3);
  }
  console.log('Public roles, historical demo rejection, group isolation, sessions and concurrent auth limits passed.');
} finally {
  if (ids.length) await db.user.deleteMany({ where: { id: { in: ids } } });
  if (groups.length) await db.group.deleteMany({ where: { id: { in: groups } } });
  await db.$disconnect();
}
