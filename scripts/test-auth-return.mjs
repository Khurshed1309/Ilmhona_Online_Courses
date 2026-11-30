import assert from 'node:assert/strict';
import { authHref, safeAuthReturnTo } from '../src/lib/auth-return.ts';

const lesson = '/student/lesson/python-345001?step=15#task';
for (const path of [
  lesson,
  '/student/lesson/stepik-58852-lesson-345001?step=2',
  '/student/dashboard',
  '/student/course?course=python-lvl-0',
  '/student/course/materials',
  '/student/progress',
  '/student/assignments',
  '/account',
]) {
  assert.equal(safeAuthReturnTo(path), path, path);
  assert.equal(safeAuthReturnTo(path, 'STUDENT'), path, path);
  assert.equal(safeAuthReturnTo(path, 'TEACHER'), path, path);
}

for (const path of ['/teacher/dashboard', '/teacher/students', '/teacher/matrix', '/teacher/assignments', '/teacher/review/submission-123']) {
  assert.equal(safeAuthReturnTo(path), path, 'Preserve teacher destinations until the account role is known.');
  assert.equal(safeAuthReturnTo(path, 'TEACHER'), path);
  assert.equal(safeAuthReturnTo(path, 'STUDENT'), null, 'Students must not be redirected into teacher pages.');
}

const rejected = [
  undefined, null, {}, ['//evil.example'], 0, '',
  'https://evil.example/student/dashboard', 'https://ilmhona.invalid/student/dashboard',
  '//evil.example', '///evil.example', '/\\evil.example', '\\evil.example',
  'javascript:alert(1)', 'data:text/html,hello', 'student/dashboard',
  '/api/auth/logout', '/api/code/run', '/login', '/register', '/design', '/admin',
  '/student', '/student/unknown', '/teacher/unknown',
  ' /student/dashboard', '/student/dashboard ',
  '/student/lesson/../dashboard', '/student/lesson/%2e%2e/dashboard',
  '/student/lesson/%252e%252e/dashboard', '/student/lesson/a/../../login',
  '/student/lesson/a%2fb', '/student/lesson/a%5cb', '/%2f%2fevil.example',
  '/student/dashboard?next=\n//evil.example', '/student/dashboard?x=\u0000',
  '/student/dashboard?x=\u007f', '/student/dashboard?x=\u0085',
  '/student/dashboard?x=\u2028', '/student/dashboard?x=\u2029',
  '/student/dashboard?x=%0a', '/student/dashboard?x=%0D', '/student/dashboard?x=%5c',
  '/student/dashboard?x=%250a', '/student/dashboard?x=%25250d',
  '/student/dashboard?x=%', '/student/dashboard?x=%GG',
  '/student/lesson/' + 'a'.repeat(2048),
];
for (const value of rejected) assert.equal(safeAuthReturnTo(value), null, JSON.stringify(value));

for (const mode of ['login', 'register']) {
  const href = authHref(mode, lesson);
  const url = new URL(href, 'https://ilmhona.example');
  assert.equal(url.pathname, `/${mode}`);
  assert.equal(url.searchParams.get('returnTo'), lesson, 'Lesson, step and fragment must survive the auth URL.');
  const other = new URL(authHref(mode === 'login' ? 'register' : 'login', url.searchParams.get('returnTo')), url);
  assert.equal(other.searchParams.get('returnTo'), lesson, 'Switching auth forms must preserve the return destination.');
  assert.equal(authHref(mode, '//evil.example'), `/${mode}`);
  assert.equal(authHref(mode), `/${mode}`);
}

console.log('Auth return regression passed: exact lesson/step, role boundaries, auth form round-trip and rejected redirect attacks.');
