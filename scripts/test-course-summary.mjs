import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeLessonProgress } from '../src/lib/course-summary.ts';

test('unstarted and empty lessons', () => {
  assert.deepEqual(summarizeLessonProgress(4), {
    totalSteps: 4, completedSteps: 0, percent: 0, status: 'NOT_STARTED', isCompleted: false,
  });
  assert.equal(summarizeLessonProgress(0).percent, 0);
});

test('progress, completion and historic completion', () => {
  assert.deepEqual(summarizeLessonProgress(4, { isCompleted: false, completedSteps: 2 }), {
    totalSteps: 4, completedSteps: 2, percent: 50, status: 'IN_PROGRESS', isCompleted: false,
  });
  assert.equal(summarizeLessonProgress(4, { isCompleted: false, completedSteps: 4 }).isCompleted, true);
  assert.deepEqual(summarizeLessonProgress(10, { isCompleted: true, completedSteps: 3 }), {
    totalSteps: 10, completedSteps: 3, percent: 30, status: 'COMPLETED', isCompleted: true,
  });
});

test('legacy progress fallback', () => {
  assert.equal(summarizeLessonProgress(8, { isCompleted: false, percent: 25 }).completedSteps, 2);
  assert.equal(summarizeLessonProgress(8, { isCompleted: true }).completedSteps, 8);
});
