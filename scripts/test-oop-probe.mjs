import assert from 'node:assert/strict';
import { submitPythonCode } from '../src/lib/python-runner.ts';

const solution = 'class Box:\n    def __init__(self, value): self.value = value\n    def twice(self): return self.value * 2\n';
const inputs = [3, 0, -2].map(value => ({
  input: JSON.stringify([['new','Box',[value]], ['ret','twice',[]]]),
  expectedOutput: String(2 * value), isHidden: true, oopProbe: true,
}));
const correct = await submitPythonCode(solution, inputs, 1, 3000);
assert.equal(correct.status, 'ACCEPTED');
assert.equal(correct.score, 1);
for (const candidate of [solution.replace('* 2', '+ 3'), 'print(6)', '']) {
  const rejected = await submitPythonCode(candidate, inputs, 1, 3000);
  assert.notEqual(rejected.status, 'ACCEPTED');
  assert.equal(rejected.score, 0);
  assert(rejected.testResults.every(t => !t.input && !t.expected && !t.actual && !t.error));
}
console.log('OOP probe: correct, partially correct and missing implementations, hidden output.');
