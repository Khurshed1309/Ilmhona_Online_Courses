// Read-only integration check against a running seeded test instance.
import assert from 'node:assert/strict';
const base = process.env.ILMHONA_TEST_URL || 'http://localhost:3000';
const headers = {};
const cookie = process.env.ILMHONA_TEST_COOKIE;
const email = process.env.ILMHONA_TEST_EMAIL;
const password = process.env.ILMHONA_TEST_PASSWORD;
let expectedUserId = null;

if (cookie) {
  headers.cookie = cookie;
} else if (email && password) {
  const login = await fetch(new URL('/api/auth/login', base), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    redirect: 'error',
  });
  assert.ok(login.ok, 'Test account login failed');
  const session = login.headers.getSetCookie().find(value => value.startsWith('cpp_auth_token='));
  assert.ok(session, 'Missing session cookie');
  headers.cookie = session.split(';', 1)[0];
  expectedUserId = (await login.json()).user.id;
}

async function get(path) {
  const response = await fetch(new URL(path, base), { headers, redirect: 'error' });
  assert.ok(response.ok, path + ': ' + response.status);
  if (path === '/api/course/summary') {
    const cache = response.headers.get('cache-control') ?? '';
    assert.match(cache, /\bprivate\b/i);
    assert.match(cache, /\bno-store\b/i);
  }
  return response.json();
}
if (cookie) {
  const account = await get('/api/auth/me');
  assert.ok(account.user, 'Test session is invalid');
  expectedUserId = account.user.id;
}
const summary = await get('/api/course/summary');
assert.equal(summary.userId, expectedUserId);
assert.ok(Array.isArray(summary.courses));
assert.ok(summary.courses.length > 0, 'Seed a test course first');
const catalog = await get('/api/course?course=' + encodeURIComponent(summary.courses[0].slug));
assert.deepEqual(summary.courses.map(c => c.slug), catalog.courses.map(c => c.slug));
for (const course of summary.courses) {
  const { course: full } = await get('/api/course?course=' + encodeURIComponent(course.slug));
  assert.equal(course.totalLessons, full.totalLessons);
  assert.equal(course.completedLessons, full.completedLessons);
  assert.deepEqual(course.lessons, full.modules.flatMap(m => m.lessons.map(l => ({
    id: l.id, title: l.title, totalSteps: l.totalSteps, completedSteps: l.completedSteps, isCompleted: l.isCompleted,
  }))));
  if (!expectedUserId) {
    assert.equal(course.completedLessons, 0);
    assert.ok(course.lessons.every(l => !l.isCompleted && l.completedSteps === 0));
  }
  if (course.lessons.length) {
    const { lesson, sidebar } = await get('/api/course/lesson/' + encodeURIComponent(course.lessons[0].id));
    assert.equal(lesson.id, course.lessons[0].id);
    assert.equal(sidebar.totalLessons, course.totalLessons);
    assert.deepEqual(
      sidebar.modules.flatMap(m => m.lessons.map(l => [l.id, l.totalSteps])),
      course.lessons.map(l => [l.id, l.totalSteps || 1]),
    );
  }
}
if (expectedUserId) {
  const progress = await get('/api/student/progress');
  assert.ok(Array.isArray(progress.weeklyProgress));
  assert.ok(Array.isArray(progress.recentSubmissions));
  assert.ok(progress.acceptedSubmissions <= progress.totalSubmissions);
}
console.log('Course summary, lesson sidebar, session and progress checks passed (' + (expectedUserId ? 'student' : 'guest') + ')');
