import assert from 'node:assert/strict';
import { submitPythonCode, runPythonCode } from '../src/lib/python-runner.ts';

const code = 'with open("lesson.txt", encoding="utf-8") as text:\n    print(text.read())\nwith open("lesson.txt", "w") as text:\n    text.write("next run should not see this")';
const cases = ['содержимое', 'second case', ''].map(content => ({
  input: '', expectedOutput: content, isHidden: true, fixtures: [{ name: 'lesson.txt', content }],
}));
const graded = await submitPythonCode(code, cases, 1, 4500);
assert.equal(graded.status, 'ACCEPTED');
assert.equal(graded.passedTests, cases.length);
assert(graded.testResults.every(test => test.input === '' && test.expected === '' && test.actual === ''));
for (const name of ['main.py', '/lesson.txt', '../lesson.txt', 'folder/lesson.txt']) {
  const invalid = await submitPythonCode(code, [{ ...cases[0], fixtures: [{ name, content: 'test' }] }], 1, 4500);
  assert.equal(invalid.status, 'RUNTIME_ERROR');
}
const oversized = await submitPythonCode(code, [{ ...cases[0], fixtures: [{ name: 'lesson.txt', content: 'a'.repeat(100_000) }] }], 1, 4500);
assert.equal(oversized.status, 'RUNTIME_ERROR');
const isolated = await runPythonCode('try:\n    open("lesson.txt")\nexcept OSError:\n    print(False)', '');
assert.equal(isolated.status, 'SUCCESS', isolated.stderr);
assert.equal(isolated.output.trim(), 'False');
console.log('Python WASI fixtures: three cases, isolation and validation passed');
