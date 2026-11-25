const assert = require('node:assert/strict');
const lessons = Array.from({ length: 8 }, (_, index) =>
  require(`../src/data/python/module-${index}.json`)
).flat();

assert.equal(lessons.length, 37);
assert.equal(new Set(lessons.map(({ id }) => id)).size, lessons.length);
let tasks = 0;
let cases = 0;

for (const lesson of lessons) {
  const { steps, archivedPracticeKeys } = lesson;
  const active = new Set(steps.map(({ key }) => key));
  assert.equal(active.size, steps.length, `Repeated step ID in ${lesson.title}`);
  assert(archivedPracticeKeys.length > 0, `Missing archive list in ${lesson.title}`);
  for (const key of archivedPracticeKeys) assert(!active.has(key), `Archived step still active: ${key}`);
  const guide = steps[0];
  assert.equal(guide.key, 'self-study-guide-v2');
  assert.equal(guide.stepType, 'THEORY');
  assert(guide.content.includes('```python') && guide.content.length > 300);
  const exercises = steps.filter(({ stepType }) => stepType === 'CODE_PRACTICE');
  assert(exercises.length >= 11, `Too few new exercises in ${lesson.title}`);
  const titles = new Set();
  for (const task of exercises) {
    assert.match(task.key, /^self-study-(core|applied|challenge)-\d+$/);
    assert(!titles.has(task.title), `Repeated exercise title ${task.title}`);
    titles.add(task.title);
    assert(task.content.trim() && task.testCases.length);
    assert(task.testCases.some(test => !test.isHidden));
    assert.equal(task.testCases.length, new Set(task.testCases.map(test => test.input)).size);
    if (!lesson.title.startsWith('Введение')) {
      assert(task.testCases.length >= 3);
      assert(task.testCases.some(test => test.isHidden));
    }
    for (const test of task.testCases) {
      assert.equal(typeof test.input, 'string');
      assert.equal(typeof test.expectedOutput, 'string');
      assert.equal(typeof test.isHidden, 'boolean');
    }
    cases += task.testCases.length;
  }
  tasks += exercises.length;
}
console.log(`Python LVL 0: ${lessons.length} lessons, ${tasks} independent exercises, ${cases} cases`);
