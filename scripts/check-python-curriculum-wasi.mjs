import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { runPythonCode } from '../src/lib/python-runner.ts';

const jobs = JSON.parse(execFileSync(process.execPath,
  ['scripts/check-python-curriculum.js', '--manifest'], { maxBuffer: 4 * 1024 * 1024 }));
const failures = [];
let next = 0;
async function check() {
  while (next < jobs.length) {
    const [name, code, input, expected] = jobs[next++];
    const result = await runPythonCode(code, input, 3500);
    if (result.status !== 'SUCCESS' || result.output !== expected || result.stderr) {
      failures.push({ name, input, expected, result });
    }
  }
}

await Promise.all([check(), check()]);
for (const failure of failures) console.error(JSON.stringify(failure));
assert.equal(failures.length, 0, 'Reference examples and solutions pass in the website Python sandbox');
console.log(`${jobs.length} запусков учебных примеров и тестов в Python WASI успешно.`);
