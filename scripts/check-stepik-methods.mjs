import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { buildRevision } from '../prisma/seed-stepik.js';
import { submitPythonCode } from '../src/lib/python-runner.ts';

const { steps } = buildRevision();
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

console.log('WASI: two independently written alternatives accepted and six realistic incorrect variants rejected.');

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
for (const step of selected) {
  const mutations = [];
  for (const [kind, code] of Object.entries(variants[step.id])) {
    const result = await submit(step, code);
    mutations.push({ kind, status: result.status, ...(result.status === 'ACCEPTED' ? { code } : {}) });
  }
  report.push({ id: Number(step.id), mutations });
}
const destination = process.env.STEPIK_MUTATION_REPORT;
if (destination) writeFileSync(destination, JSON.stringify(report, null, 2) + '\n');
const analyzed = report.flatMap(step => step.mutations);
console.log({ steps: report.length, withoutGeneratedVariants: report.filter(step => !step.mutations.length).length,
  variants: analyzed.length, statuses: Object.fromEntries(Object.entries(Object.groupBy(analyzed, mutation => mutation.status)).map(([key, items]) => [key, items.length])) });
