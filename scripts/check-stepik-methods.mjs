import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildRevision } from '../prisma/seed-stepik.js';
import { submitPythonCode } from '../src/lib/python-runner.ts';

const { steps } = buildRevision();
const review = JSON.parse(readFileSync(new URL('../src/data/stepik-58852/mutation-review.json', import.meta.url), 'utf8'));
const graded = steps.filter(step => step.solutionCode).map(step => ({
  id: step.id.split('-').at(-1),
  source: step.solutionCode,
  cases: JSON.parse(step.testCases),
  timeLimit: step.timeLimitMs,
}));
const submit = (step, code) => submitPythonCode(code, step.cases, 1, step.timeLimit);

const teachingChecks = [
  {
    id: '1177784',
    correct: "n = int(input())\nsquares = [n ** 2 for n in range(1, n + 1)]\nfor square in squares:\n    print(square)",
    wrong: [
      "print(*[n ** 2 for n in range(1, int(input()) + 1)], sep='\\n')",
      "for value in range(1, int(input()) + 1):\n    print(value ** 2)",
      "values = [value ** 2 for value in range(1, int(input()))]\nfor value in values:\n    print(value)",
    ],
  },
  {
    id: '1177783',
    correct: "values = [int(token) ** 3 for token in input().split()]\nfor index in range(len(values)):\n    if index:\n        print(' ', end='')\n    print(values[index], end='')",
    wrong: [
      "print(*[int(token) ** 3 for token in input().split()])",
      "values = [int(token) ** 2 for token in input().split()]\nfor i, value in enumerate(values):\n    print(value, end=' ' if i < len(values) - 1 else '\\n')",
    ],
  },
];
for (const { id, correct, wrong } of teachingChecks) {
  const step = graded.find(step => step.id === id);
  assert.equal((await submit(step, correct)).status, 'ACCEPTED', id + ' alternative');
  for (const variant of wrong) assert.equal((await submit(step, variant)).status, 'WRONG_ANSWER', id + ' wrong variant');
}
const password = graded.find(step => step.id === '1222004');
const skipsSquareRoot = password.source.replace('isqrt(b)+1', 'isqrt(b)');
assert.notEqual(skipsSquareRoot, password.source);
assert.equal((await submit(password, skipsSquareRoot)).status, 'WRONG_ANSWER', '1222004 missing square root divisor');

for (const [id, corrected, old] of [
  ['5821650', '[c.casefold() for c in s if c.isalpha()]', "''.join(c.upper() for c in s if c.isalpha())"],
  ['1221991', "[c.casefold() for c in text if c not in ' ,.!?-']", "''.join(c.upper() for c in text if c not in ' ,.!?-')"],
]) {
  const step = graded.find(entry => entry.id === id);
  const wrong = step.source.replace(corrected, old);
  assert.notEqual(wrong, step.source, id);
  assert.equal((await submit(step, wrong)).status, 'WRONG_ANSWER', id + ' incorrect Unicode normalization');
}
console.log('WASI: two independent alternatives accepted and eight known incorrect variants rejected.');

if (!process.argv.includes('--mutations')) process.exit(0);
const lane = Number(process.env.STEPIK_TEST_LANE ?? 0);
const lanes = Number(process.env.STEPIK_TEST_LANES ?? 1);
assert(Number.isInteger(lane) && Number.isInteger(lanes) && lane >= 0 && lane < lanes);
const selected = graded.filter((_, index) => index % lanes === lane);
const generated = spawnSync('python3', [fileURLToPath(new URL('./stepik-code-mutations.py', import.meta.url))], {
  input: JSON.stringify(Object.fromEntries(selected.map(step => [step.id, step.source]))),
  encoding: 'utf8',
  maxBuffer: 4 * 1024 * 1024,
});
assert.equal(generated.status, 0, generated.stderr);
const variants = JSON.parse(generated.stdout);
const report = [];
const failures = [];
for (const step of selected) {
  const mutations = [];
  const { mutations: candidates, alternative: [alternative, rewrite] } = variants[step.id];
  if (!Object.keys(candidates).length) failures.push({ id: step.id, missingMutation: true });
  const correct = await submit(step, alternative);
  if (correct.status !== 'ACCEPTED') failures.push({ id: step.id, alternative: rewrite, status: correct.status });
  // A common per-exercise mistake: leaving debug text in the final output.
  const relevant = step.cases.find(test => !test.ignoreEmptyArtifact) ?? step.cases[0];
  const debug = await submitPythonCode(step.source + '\nprint("debug")\n', [relevant], 1, step.timeLimit);
  if (debug.status !== 'WRONG_ANSWER') failures.push({ id: step.id, debug: debug.status });
  for (const [kind, { code, key }] of Object.entries(candidates)) {
    const result = await submit(step, code);
    const reviewed = review[step.id + ':' + kind];
    const allowed = reviewed?.key === key && reviewed.classification !== 'bug';
    if (result.status === 'ACCEPTED' && !allowed) failures.push({ id: step.id, kind, key, code });
    mutations.push({ kind, key, status: result.status, classification: allowed ? reviewed.classification : undefined,
      ...(result.status === 'ACCEPTED' ? { code } : {}) });
  }
  report.push({ id: Number(step.id), alternative: { rewrite, status: correct.status }, debug: debug.status, mutations });
}
const destination = process.env.STEPIK_MUTATION_REPORT;
if (destination) writeFileSync(destination, JSON.stringify(report, null, 2) + '\n');
const analyzed = report.flatMap(step => step.mutations);
console.log({ steps: report.length, withoutGeneratedVariants: report.filter(step => !step.mutations.length).length,
  variants: analyzed.length, statuses: Object.fromEntries(Object.entries(Object.groupBy(analyzed, mutation => mutation.status)).map(([key, items]) => [key, items.length])) });

assert.deepEqual(failures, [], 'Unreviewed accepted mutations or failed grading controls');
