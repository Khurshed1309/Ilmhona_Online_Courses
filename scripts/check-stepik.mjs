import assert from 'node:assert/strict';
import { buildRevision } from '../prisma/seed-stepik.js';
import { normalizeHtml } from './stepik-html.cjs';
import authorInteraction from './stepik-interactions.cjs';
import { checkStepik } from '../src/lib/stepik.ts';
import { matchesPythonOutput } from '../src/lib/python-output.cjs';
import { submitPythonCode } from '../src/lib/python-runner.ts';

const revision = buildRevision();
assert.equal(revision.steps.length, 994);
assert.equal(revision.modules.length, 17);
assert.equal(revision.lessons.length, 67);
assert.equal(revision.closed.length, 3);
const xss = normalizeHtml('<script>alert(1)</script><a href="javascript:alert(2)">x</a><img src="https://ucarecdn.stepik.net/x" onerror="alert(3)"><iframe src="https://example.org/embed"></iframe>', 'https://stepik.org/').html;
assert.doesNotMatch(xss, /script|onerror|<iframe|alert/);
assert.match(xss, /https:\/\/ucarecdn\.stepik\.net\/x/);
assert.match(xss, /https:\/\/example\.org\/embed/);
assert.ok(revision.steps.some(step => step.content.includes('<math')));
assert.equal(revision.audit.reduce((total, step) => total + step.structuredSamples, 0), 705);
assert.equal(matchesPythonOutput('6.2139999999999995\n', '6.214', 1e-9), true);
assert.equal(matchesPythonOutput('6.2139999999999995\n', '6.214'), false);
const interactions = [
  [{ kind: 'choice', options: ['A', 'B', 'C'], multiple: true }, [0, 2], [2, 0], [1]],
  [{ kind: 'number' }, '1.5', '1,5', '2'],
  [{ kind: 'string' }, 'пример', 'пример', 'Пример'],
  [{ kind: 'matching', prompts: ['P', 'Q'], options: ['A', 'B'] }, [1, 0], [1, 0], [0, 1]],
  [{ kind: 'fill-blanks', segments: ['x', '=', ''], options: [['+'], []] }, ['+', '1'], ['+', '1'], ['+', '2']],
  [{ kind: 'sorting', options: ['A', 'B'] }, [1, 0], [1, 0], [0, 1]],
  [{ kind: 'table', rows: ['P'], columns: ['A', 'B'], multiple: true }, [[0, 1]], [[1, 0]], [[0]]],
];
for (const [interaction, key, correct, wrong] of interactions) {
  const data = { grading: 'verified', ...authorInteraction(interaction.kind, interaction.multiple, { interaction, accepted: [key] }) };
  assert.equal(checkStepik(data, correct), true, interaction.kind);
  assert.equal(checkStepik(data, wrong), false, interaction.kind);
}
assert.equal(checkStepik(null, 1), null);
const graded = revision.steps.filter(step => step.solutionCode);
let tests = 0;
const failures = [];
for (const step of graded) {
  const cases = JSON.parse(step.testCases);
  const result = await submitPythonCode(step.solutionCode, cases, step.maxScore, step.timeLimitMs);
  if (result.status !== 'ACCEPTED') {
    const failed = result.testResults?.filter(test => !test.passed).map(test => test.testIndex);
    failures.push({ id: step.id, status: result.status, failed });
  }
  tests += cases.length;
}
assert.deepEqual(failures, []);
console.log(`${graded.length} эталонов, ${tests} тестов в Python WASI; 994 записи сверены`);
