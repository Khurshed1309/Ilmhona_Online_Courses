import assert from 'node:assert/strict';
import test from 'node:test';
import { publicLessonTest, selectLessonTests } from '../src/lib/lesson-test-suite.ts';
import { submitPythonCode } from '../src/lib/python-runner.ts';

const cases = [
  { input: '5', expectedOutput: '25' },
  { input: '6', expectedOutput: '36' },
  { input: '7', expectedOutput: '49', isHidden: true },
  { input: '0', expectedOutput: '0', isHidden: true },
  { input: '-4', expectedOutput: '16', isHidden: true },
  { input: '100', expectedOutput: '10000', isHidden: true },
];

test('selected cases are stable, exercise distinct scenarios and publish the exact values', () => {
  const raw = JSON.stringify(cases);
  const selected = selectLessonTests(raw);
  assert.equal(selected.length, 3);
  assert.deepEqual(selected, selectLessonTests(raw));
  assert(selected.includes(selected.find(item => +item.input <= 0)));
  assert(selected.includes(selected.find(item => +item.input >= 10)));
  assert.deepEqual(selected.map(publicLessonTest).map(item => item.input), selected.map(item => item.input));
  assert(selected.map(publicLessonTest).every(item => !Object.hasOwn(item, 'isHidden')));
  assert.deepEqual(JSON.parse(raw), cases);
});

test('small suites, duplicate cases, grouped data and example-only lessons', () => {
  assert.equal(selectLessonTests(JSON.stringify(cases.slice(0, 3))).length, 3);
  assert.equal(selectLessonTests(JSON.stringify([cases[0], cases[0]])).length, 1);
  assert.deepEqual(selectLessonTests(JSON.stringify([{ testCases: cases.slice(0, 1) }, { testCases: cases.slice(1, 2) }]), { taskIndex: 1 }), cases.slice(1, 2));
  assert.deepEqual(selectLessonTests(JSON.stringify(cases), { examplesOnly: true }), cases.slice(0, 2));
  assert.deepEqual(selectLessonTests('malformed'), []);
});

test('the public payload omits internal fields and describes non-exact output', () => {
  const fixture = { name: 'numbers.txt', content: '2\n3\n' };
  const shown = publicLessonTest({
    input: 'print(dice())', expectedOutput: '', outputProperty: 'dice', isHidden: true,
    fixtures: [fixture], solutionCode: 'secret-reference', codeRules: ['for1'],
  });
  assert.deepEqual(shown.fixtures, [fixture]);
  assert.match(shown.expectedDisplay, /от 1 до 6/);
  assert.match(shown.expectedDisplay, /разнообразие/);
  assert.deepEqual(shown.requirements, ['использовать цикл for']);
  assert.doesNotMatch(JSON.stringify(shown), /secret-reference|isHidden|codeRules/);
});

test('correct alternative, incorrect output and runtime errors in the Python sandbox', async () => {
  const selected = selectLessonTests(JSON.stringify(cases));
  const options = { publicTestResults: true };
  for (const solution of ['print(int(input()) ** 2)', 'n = int(input())\nprint(n * n)']) {
    const result = await submitPythonCode(solution, selected, 5, 2000, options);
    assert.equal(result.status, 'ACCEPTED', result.error);
    assert.equal(result.passedTests, selected.length);
  }
  const wrong = await submitPythonCode('print(int(input()) + 5)', selected, 5, 2000, options);
  assert.equal(wrong.status, 'WRONG_ANSWER');
  assert.equal(wrong.passedTests, 0);
  assert.deepEqual(wrong.testResults.map(row => [row.testIndex, row.input, row.expected, row.isHidden, row.failureType]),
    selected.map((item, index) => [index + 1, item.input, item.expectedOutput, false, 'WRONG_ANSWER']));
  const error = await submitPythonCode('print(missing_variable)', selected, 5, 2000, options);
  assert.equal(error.status, 'RUNTIME_ERROR');
  assert.match(error.testResults[0].error, /NameError/);
});

test('OOP checks expose operations and diagnostics without changing class grading', async () => {
  const operation = { input: JSON.stringify([['new', 'Counter', [4]], ['ret', 'value', []]]),
    expectedOutput: '4', oopProbe: true, isHidden: true };
  const [selected] = selectLessonTests(JSON.stringify([operation]));
  assert.equal(publicLessonTest(selected).inputLabel, 'Операции с объектами (JSON)');
  const options = { publicTestResults: true };
  let result = await submitPythonCode('class Counter:\n    def __init__(self, n): self.n = n\n    def value(self): return self.n',
    [selected], 1, 2000, options);
  assert.equal(result.status, 'ACCEPTED');
  result = await submitPythonCode('class Counter:\n    def __init__(self, n): pass\n    def value(self): return 0',
    [selected], 1, 2000, options);
  assert.equal(result.status, 'WRONG_ANSWER');
  assert.equal(result.testResults[0].input, operation.input);
  assert.equal(result.testResults[0].expected, '4');
  assert.equal(result.testResults[0].actual.trim(), '0');
});

test('opening a property test preserves its existing variation check', async () => {
  const checks = [
    { input: 'print(dice())', expectedOutput: '', outputProperty: 'dice' },
    { input: 'for _ in range(4):\n    print(dice())', expectedOutput: '', outputProperty: 'dice', isHidden: true },
  ].map(check => ({ ...check, functionName: 'dice' }));
  const selected = selectLessonTests(JSON.stringify(checks));
  const result = await submitPythonCode('def dice(): return 1', selected, 1, 2000, { publicTestResults: true });
  assert.deepEqual(result.testResults.map(item => item.passed), [true, false]);
  assert.equal(result.testResults[1].isHidden, false);
  assert.match(result.testResults[1].expected, /разнообразие/);
});
