import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildBrowserRevision } from './stepik-browser-revision.cjs';
import { submitPythonCode } from '../src/lib/python-runner.ts';
import { checkStepik, publicStepik, readStepik } from '../src/lib/stepik.ts';

const [configPath, capturePath, reviewPath] = process.argv.slice(2);
assert.ok(configPath && capturePath && reviewPath, 'Pass config, capture and private review paths');
const parse = path => JSON.parse(readFileSync(path, 'utf8'));
const revision = buildBrowserRevision(parse(configPath), readFileSync(capturePath), parse(reviewPath));
let programs = 0, cases = 0, interactions = 0, surveys = 0;
for (const step of revision.steps) {
  const data = readStepik(step.id, step.quizData);
  const publicData = publicStepik(step.id, step.quizData);
  assert(publicData && !('accepted' in publicData) && !('solutionCode' in publicData), step.id);
  if (step.stepType === 'THEORY') continue;
  assert.equal(data?.grading, 'verified', step.id);
  if (data.interaction) {
    assert.equal(checkStepik(data, null), false, step.id);
    for (const key of data.accepted) assert.equal(checkStepik(data, key), true, step.id);
    if (data.survey) {
      assert.equal(checkStepik(data, [0]), true, step.id);
      assert.equal(step.maxScore, 0, step.id);
      surveys++;
    } else {
      assert(data.accepted.length > 0);
      assert.equal(checkStepik(data, data.kind === 'string' ? 'incorrect' : [-1]), false, step.id);
      interactions++;
    }
    continue;
  }
  const tests = JSON.parse(step.testCases);
  assert(tests.length >= 2 && tests.every(t => t.isHidden && t.origin === 'ilmhona'), step.id);
  const accept = await submitPythonCode(step.solutionCode, tests, step.maxScore, step.timeLimitMs);
  assert.equal(accept.status, 'ACCEPTED', step.id);
  const reject = await submitPythonCode('print("incorrect")', tests, step.maxScore, step.timeLimitMs);
  assert.notEqual(reject.status, 'ACCEPTED', step.id);
  assert(reject.testResults.every(t => !t.input && !t.actual && !t.expected && !t.error));
  programs++;
  cases += tests.length;
}
console.log({ programs, cases, interactions, surveys });
