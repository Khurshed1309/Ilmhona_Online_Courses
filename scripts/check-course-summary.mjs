// Optional integration check against a running test instance.
// Set ILMHONA_TEST_URL and, for authenticated progress, ILMHONA_TEST_COOKIE.
import assert from 'node:assert/strict';
const base = process.env.ILMHONA_TEST_URL || 'http://localhost:3000';
const headers = process.env.ILMHONA_TEST_COOKIE ? { cookie: process.env.ILMHONA_TEST_COOKIE } : {};
async function get(path) {
  const response = await fetch(new URL(path, base), { headers });
  assert.ok(response.ok, path + ': ' + response.status);
  return response.json();
}
const summary = await get('/api/course/summary');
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
}
console.log('Dashboard summary matches full course catalog');
