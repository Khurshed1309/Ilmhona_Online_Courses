import assert from 'node:assert/strict';
import { runCppCode, submitCppCode } from '../src/lib/cpp-runner.ts';
import { runPythonCode, submitPythonCode } from '../src/lib/python-runner.ts';
import { executionQueue } from '../src/lib/execution-queue.ts';

const first = 'int main(){ return 0; }';
const second = '#include <cstdio>\nint main(){int n; scanf("%d", &n); printf("%d", n + 1);}';
const learner = { owner: 'one' };
assert.equal((await runCppCode(first, '', learner)).timings.artifactHit, 0);
const firstRun = await runCppCode(second, '6', learner);
assert.equal(firstRun.output, '7');
assert.equal(firstRun.timings.artifactHit, 0);

const python = "import os, builtins\nprint(os.path.exists('/probe'), hasattr(builtins, 'probe'))\nopen('/probe', 'w').write(input())\nbuiltins.probe = True";
const tests = ['alpha', 'beta', 'gamma'].map(input => ({ input, expectedOutput: 'False False', isHidden: true }));
assert.equal((await submitPythonCode(python, tests, 3, 2000, learner)).status, 'ACCEPTED');
assert.equal((await runPythonCode(python, 'independent', 2000, { owner: 'another' })).output, 'False False\n');

const graded = await submitCppCode(second, [{ input: '2', expectedOutput: '3' }], 1, 2000, learner);
assert.equal(graded.status, 'ACCEPTED');
assert.equal(graded.timings.artifactHit, 1, 'Bytecode must survive a language switch');
assert.equal((await runCppCode(first, '', learner)).timings.artifactHit, 1);
assert.equal((await runCppCode(second, '4', learner)).output, '5', 'Reloading an older cached artifact must restore the right module');
const foreign = await runCppCode(second, '8', { owner: 'another' });
assert.equal(foreign.timings.artifactHit, 0);
assert.equal(foreign.output, '9');
const timed = await runPythonCode('while True: pass', '', 250, learner);
assert.equal(timed.status, 'TIME_LIMIT_EXCEEDED');
assert.equal((await runPythonCode('print(42)', '', 2000, learner)).output, '42\n');

const order = [];
let release;
const active = executionQueue.schedule('first', new AbortController().signal, () => {}, () => new Promise(resolve => {
  order.push('first');
  release = resolve;
}));
const removed = new AbortController();
const cancelled = executionQueue.schedule('removed', removed.signal, () => {}, async () => order.push('removed'));
const jobs = ['second', 'third', 'fourth'].map(owner =>
  executionQueue.schedule(owner, new AbortController().signal, () => {}, async () => order.push(owner)));
assert.equal(await executionQueue.schedule('third', new AbortController().signal, () => {}, async () => 1), null);
removed.abort();
assert.equal(await cancelled, null);
release();
await Promise.all([active, ...jobs]);
assert.deepEqual(order, ['first', 'second', 'third', 'fourth']);
console.log('Verified FIFO admission, cancellation, state isolation, owner-scoped artifact reuse and recovery after timeout.');
