import stepik from '../prisma/seed-stepik.js';
import advanced from '../prisma/seed-python-advanced.js';
import python from '../src/data/python-course/index.js';
import { publicLessonTest, selectLessonTests } from '../src/lib/lesson-test-suite.ts';
import { stepikExamplesOnly } from '../src/lib/stepik.ts';
import { readFileSync } from 'node:fs';

const columns = (name, steps) => {
  const result = { course: name, tasks: steps.length, withoutTests: 0, before: 0, after: 0, removed: 0, hiddenAfter: 0 };
  for (const step of steps) {
    const raw = typeof step.testCases === 'string' ? step.testCases : JSON.stringify(step.testCases ?? []);
    const count = JSON.parse(raw).length;
    const selected = selectLessonTests(raw, { examplesOnly: stepikExamplesOnly(step.id ?? '', step.quizData ?? null) });
    result.before += count;
    result.after += selected.length;
    result.withoutTests += Number(!count);
    result.hiddenAfter += selected.map(publicLessonTest).filter(item => item.isHidden === true).length;
  }
  result.removed = result.before - result.after;
  return result;
};
const code = steps => steps.filter(step => step.stepType === 'CODE_PRACTICE');
const cpp = JSON.parse(readFileSync(new URL('../src/data/curriculum-compiled.json', import.meta.url)));
console.table([
  columns('Python Level 0 (Stepik)', code(stepik.buildRevision().steps)),
  columns('Python Level 1 (repository)', code(advanced.buildAdvancedRevision('').steps)),
  columns('Python Level 0 (Ilmhona)', code(python.modules.flatMap(module => module.lessons.flatMap(lesson => lesson.steps)))),
  columns('Python Level 0 (legacy)', code(python.legacyModules.flatMap(module => module.lessons.flatMap(lesson => lesson.steps)))),
  columns('C++', cpp.flatMap(lesson => [...(lesson.practiceTasks ?? []), ...(lesson.homework ?? []).map(() => ({
    testCases: [{ input: '', expectedOutput: '' }],
  }))])),
]);
console.log('OOP and separately provisioned data are not in this repository snapshot.');
