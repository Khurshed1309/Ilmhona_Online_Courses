// Process a private manifest. The checkpoint contains only IDs, digests and verdicts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, renameSync, existsSync } from 'node:fs';
import { submitPythonCode } from '../src/lib/python-runner.ts';
import { checkStepik, publicStepik } from '../src/lib/stepik.ts';

const [manifestPath, checkpointPath, laneText = '0', lanesText = '1'] = process.argv.slice(2);
if (!manifestPath || !checkpointPath) throw new Error('Usage: verify-course-queue MANIFEST CHECKPOINT [LANE LANES]');
const lane = Number(laneText), lanes = Number(lanesText);
assert(Number.isSafeInteger(lanes) && lanes > 0 && Number.isSafeInteger(lane) && lane >= 0 && lane < lanes);
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
assert(manifest.courseId && manifest.runtimeVersion && /^[a-f0-9]{64}$/.test(manifest.archiveDigest));
const path = checkpointPath + '.' + lane;
const previous = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
const seen = new Set();

async function verify(item) {
  if (item.kind === 'code') {
    const hidden = item.tests.filter(t => t.isHidden);
    const open = new Set(item.tests.filter(t => !t.isHidden).map(t => t.input));
    if (item.completeInputDomain) {
      const cases = new Set(item.tests.map(t => t.input));
      assert.equal(cases.size, item.completeInputDomain.length);
      assert(item.completeInputDomain.every(input => cases.has(input)));
    } else {
      assert(new Set(hidden.map(t => t.input).filter(input => !open.has(input))).size >= 2);
    }
    const mutationCases = item.completeInputDomain ? item.tests : hidden;
    assert(item.reference.trim() && item.alternative.trim() && item.reference !== item.alternative);
    assert(item.mutations.length && item.mutations.every(code => code.trim()));
    for (const code of [item.reference, item.alternative]) {
      const r = await submitPythonCode(code, item.tests, 1, item.timeLimitMs);
      assert(r.status === 'ACCEPTED' && r.passedTests === item.tests.length);
    }
    for (const code of item.mutations) {
      const r = await submitPythonCode(code, mutationCases, 1, item.timeLimitMs);
      assert(r.status === 'WRONG_ANSWER');
    }
    return item.tests.length * 2 + mutationCases.length * item.mutations.length;
  }
  assert(item.kind === 'interaction' && item.data.accepted?.length && item.wrongAnswers?.length);
  const exposed = publicStepik(item.id, JSON.stringify(item.data));
  assert(exposed && !('accepted' in exposed));
  for (const answer of item.data.accepted) assert.equal(checkStepik(item.data, answer), true);
  for (const answer of item.wrongAnswers) assert.equal(checkStepik(item.data, answer), false);
  return item.data.accepted.length + item.wrongAnswers.length;
}

const results = {};
for (const item of manifest.items) {
  assert(typeof item.id === 'string' && item.id && !seen.has(item.id));
  seen.add(item.id);
  const partition = createHash('sha256').update(item.id).digest().readUInt32BE(0) % lanes;
  if (partition !== lane) continue;
  const digest = createHash('sha256').update(JSON.stringify([manifest.courseId, manifest.archiveDigest, manifest.runtimeVersion, item])).digest('hex');
  if (previous[item.id]?.digest === digest && previous[item.id].status === 'verified') {
    results[item.id] = previous[item.id];
  } else {
    try { results[item.id] = { digest, status: 'verified', checks: await verify(item) }; }
    catch { results[item.id] = { digest, status: 'needs-review' }; }
  }
  // Keep unvisited entries until this pass finishes, including after interruptions.
  previous[item.id] = results[item.id];
  writeFileSync(path + '.tmp', JSON.stringify(previous), { mode: 0o600 });
  renameSync(path + '.tmp', path);
}
writeFileSync(path + '.tmp', JSON.stringify(results), { mode: 0o600 });
renameSync(path + '.tmp', path);
const failed = Object.values(results).filter(row => row.status !== 'verified').length;
console.log({ lane, checked: Object.keys(results).length, needsReview: failed });
if (failed) process.exitCode = 1;
