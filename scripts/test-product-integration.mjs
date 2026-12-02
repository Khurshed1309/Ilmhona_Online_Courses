import { randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const origin = new URL(process.env.STEP_PROGRESS_TEST_ORIGIN ?? 'http://127.0.0.1:3100');
const localHosts = ['localhost', '127.0.0.1'];
assert(origin.protocol === 'http:' && localHosts.includes(origin.hostname));
const databaseUrls = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'].map(key => new URL(process.env[key]));
assert(databaseUrls.every(url => localHosts.includes(url.hostname) && url.protocol.startsWith('postgres')));
assert.equal(databaseUrls[0].host + databaseUrls[0].pathname, databaseUrls[1].host + databaseUrls[1].pathname);

const db = new PrismaClient();
const ids = [];
const groups = [];
const password = randomBytes(20).toString('hex');
const suffix = randomBytes(7).toString('hex');
const teacherLogins = ['teacher-' + suffix, 'other-' + suffix];
const login = 'activity-' + suffix;
const cookieFor = response => response.headers.getSetCookie()[0]?.split(';')[0];
const request = (path, options = {}) => fetch(new URL(path, origin), { ...options, redirect: 'manual' });
const json = (method, body, cookie, headers = {}) => ({
  method, body: JSON.stringify(body),
  headers: { 'Content-Type': 'application/json', ...(cookie && { cookie }), ...headers },
});
const profile = { name: 'Учебный профиль', bio: 'Тестовый пользователь', dailyStudyGoal: 5 };

try {
  assert.equal((await request('/api/student/activity')).status, 401);
  assert.equal((await request('/api/auth/login', json('POST', { login: 'x'.repeat(5000) }))).status, 413);
  assert.equal((await request('/api/auth/register', json('POST', { name: 'x'.repeat(5000) }))).status, 413);
  assert.equal((await request('/api/auth/logout', json('POST', {}, null, { Origin: 'https://outside.invalid' }))).status, 403);
  assert.equal((await request('/api/auth/logout', json('POST', {}, null, { 'Sec-Fetch-Site': 'cross-site' }))).status, 403);
  assert.equal((await request('/')).headers.get('x-content-type-options'), 'nosniff');
  assert.match((await request('/')).headers.get('content-security-policy'), /frame-ancestors 'none'/);
  const register = await request('/api/auth/register', json('POST', { login, name: 'Учебный аккаунт', password }, null, { Origin: origin.origin }));
  assert.equal(register.status, 200);
  const studentId = (await register.json()).user.id;
  ids.push(studentId);
  const cookie = cookieFor(register);
  const headers = { cookie };
  assert.equal((await request('/api/account/profile', json('PATCH', { ...profile, dailyStudyGoal: 0 }, cookie))).status, 400);
  const saved = await request('/api/account/profile', json('PATCH', { ...profile, role: 'TEACHER', id: 'other' }, cookie));
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).user.dailyStudyGoal, 5);
  const current = (await (await request('/api/auth/me', { headers })).json()).user;
  assert.equal(current.role, 'STUDENT');
  assert.equal(current.name, profile.name);
  assert.equal((await request('/api/teacher/students?format=csv', { headers })).status, 403);
  assert.equal((await request('/api/code/run', json('POST', { language: 'python', code: 'x'.repeat(550000) }, cookie))).status, 413);

  for (const teacherLogin of teacherLogins) {
    const loginHash = await bcrypt.hash(password, 8);
    const teacher = await db.user.create({ data: { role: 'TEACHER', name: teacherLogin, login: teacherLogin, passwordHash: loginHash } });
    ids.push(teacher.id);
    const group = await db.group.create({ data: { name: teacherLogin, teacherId: teacher.id, code: teacherLogin } });
    groups.push(group.id);
  }
  await db.user.update({ where: { id: studentId }, data: { groupId: groups[0] } });
  const example = await db.lessonStep.findUniqueOrThrow({ where: { id: 'stepik-58852-step-966834' } });
  await db.stepProgress.create({ data: { studentId, stepId: example.id, isCompleted: true, completedAt: new Date() } });
  const activity = await request('/api/student/activity', { headers });
  assert.equal(activity.status, 200);
  assert.match(activity.headers.get('cache-control'), /no-store/);
  const result = await activity.json();
  assert.equal(result.goal, 5);
  assert.equal(result.today.steps, 1);
  assert.equal(result.streak, 1);
  for (const [index, teacherLogin] of teacherLogins.entries()) {
    const signIn = await request('/api/auth/login', json('POST', { login: teacherLogin, password }));
    assert.equal(signIn.status, 200);
    const csv = await request('/api/teacher/students?format=csv', { headers: { cookie: cookieFor(signIn) } });
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get('content-type'), /^text\/csv/);
    assert.equal((await csv.text()).includes(profile.name), index === 0);
  }
  console.log('Verified profile, goals, activity, HTTP safeguards, execution size limits and teacher report isolation.');
} finally {
  await db.user.deleteMany({ where: { id: { in: ids.slice(0, 1) } } });
  await db.group.deleteMany({ where: { id: { in: groups } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
}
