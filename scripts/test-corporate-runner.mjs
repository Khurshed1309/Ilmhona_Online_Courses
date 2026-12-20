import assert from 'node:assert/strict';
import { runPythonCode } from '../src/lib/python-runner.ts';
import { runCppCode } from '../src/lib/cpp-runner.ts';
import { runIsolatedBatch } from '../src/lib/execution-client.ts';

assert.equal(process.env.ILMHONA_DEPLOYMENT, 'corporate');
assert.ok(process.env.ILMHONA_RUNNER_SOCKET);

const phases = [];
const python = await runPythonCode('print(int(input()) + 1)', '41', 4500, {
  progress: event => phases.push(event.stage),
});
assert.equal(python.status, 'SUCCESS');
assert.equal(python.output.trim(), '42');
assert.ok(phases.includes('running'));

const cpp = await runCppCode('#include <iostream>\nint main(){ std::cout << 42; }', '');
assert.equal(cpp.status, 'SUCCESS');
assert.equal(cpp.output.trim(), '42');

const batch = await runIsolatedBatch('python', {
  code: 'print(input())', inputs: ['one', 'two'], grading: true,
  deadlineMs: 24_000, startupMs: 20_000, perTestMs: 3000,
});
assert.deepEqual(batch.cases.map(result => result.output.trim()), ['one', 'two']);

process.env.ILMHONA_RUNNER_SOCKET += '.missing';
const disconnected = await runPythonCode('print(42)', '');
assert.equal(disconnected.status, 'RUNTIME_ERROR');
assert.match(disconnected.error, /Изолированная среда выполнения недоступна/);

delete process.env.ILMHONA_RUNNER_SOCKET;
const unavailable = await runPythonCode('print(42)', '');
assert.equal(unavailable.status, 'RUNTIME_ERROR');
assert.match(unavailable.error, /Изолированная среда выполнения недоступна/);
console.log('Corporate Python, C++, batch results, progress and fail-closed behavior passed.');
