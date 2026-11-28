import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { buildRevision } from '../prisma/seed-stepik.js';

const base = new URL(process.env.STEP_PROGRESS_TEST_ORIGIN ?? 'http://localhost:3100');
const dbAddress = new URL(process.env.DATABASE_URL);
const isLocal = url => ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
assert(isLocal(base) && isLocal(dbAddress), 'Run only with an isolated local app and database');

const db = new PrismaClient();
const tag = randomUUID();
const identities = Array.from({ length: 20 }, (_, i) => ({ id: 'perf-' + tag + '-' + i,
  email: tag + '-' + i + '@example.test', name: 'Execution benchmark', role: 'STUDENT' }));
const cookies = identities.map(row => 'cpp_auth_token=' + jwt.sign({
  userId: row.id, email: row.email, role: row.role, name: row.name,
}, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '15m' }));
const py = 'print(int(input())+1)';
const cpp = '#include <iostream>\nint main(){int n;std::cin>>n;std::cout<<n+1;}';

async function execute(path, payload, index, streaming = false) {
  const started = performance.now();
  const res = await fetch(new URL(path, base), {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookies[index],
      ...(streaming ? { Accept: 'application/x-ndjson' } : {}) },
    body: JSON.stringify(payload),
  });
  let body;
  if (streaming) {
    const messages = (await res.text()).trim().split('\n').map(line => JSON.parse(line));
    const end = messages.at(-1);
    assert.equal(end.type, 'result');
    assert.equal(end.status, 200);
    const stages = messages.filter(m => m.type === 'progress').map(m => m.stage);
    for (const phase of ['auth', 'loading', 'preparing', 'grading', 'saving']) assert(stages.includes(phase), phase);
    body = end.data;
  } else body = await res.json();
  return { ms: performance.now() - started, http: res.status, status: body.status, timings: body.timings,
    output: body.output, totalTests: body.totalTests };
}

const percentile = (values, fraction) => {
  const sorted = values.toSorted((a, b) => a - b);
  return Math.round(sorted[Math.max(0, Math.ceil(fraction * sorted.length) - 1)]);
};
function report(workload, rows) {
  console.log(JSON.stringify({ workload, n: rows.length,
    p50: percentile(rows.map(r => r.ms), .5), p95: percentile(rows.map(r => r.ms), .95),
    accepted: rows.filter(r => r.status === 'SUCCESS' || r.status === 'ACCEPTED').length,
    rejects: rows.filter(r => r.http !== 200).length, rows }));
}

try {
  await db.user.createMany({ data: identities.map(row => ({ ...row, passwordHash: 'local-fixture-only' })) });
  for (const language of ['python', 'cpp']) {
    const code = language === 'python' ? py : cpp;
    const call = (index, id = '') => execute('/api/code/run', {
      language, code: code + (id ? ('\n' + (language === 'cpp' ? '//' : '#') + id) : ''), input: String(index),
    }, index);
    report(language + '-cold', [await call(0)]);
    const warm = [];
    for (let i = 0; i < 12; i++) warm.push(await call(0));
    report(language + '-warm', warm);
    for (const users of [1, 5, 10, 20]) {
      const rows = await Promise.all(Array.from({ length: users }, (_, i) => call(i, language === 'cpp' ? 'group-' + users : '')));
      rows.forEach((row, i) => {
        assert.equal(row.status, 'SUCCESS', JSON.stringify(row));
        assert.equal(row.output?.trim(), String(i + 1));
      });
      report(language + '-concurrent-' + users, rows);
    }
  }
  const { steps } = buildRevision();
  const fixture = steps.find(step => step.solutionCode && JSON.parse(step.testCases ?? '[]').length === 8);
  assert(fixture);
  const runs = [];
  for (let i = 0; i < 12; i++) {
    const row = await execute('/api/code/submit', { code: fixture.solutionCode, stepId: fixture.id }, 0, i === 0);
    assert.equal(row.status, 'ACCEPTED', JSON.stringify(row));
    assert.equal(row.totalTests, 8);
    runs.push(row);
  }
  report('python-grade-8', runs);
} finally {
  await db.user.deleteMany({ where: { id: { startsWith: 'perf-' + tag + '-' } } });
  await db.$disconnect();
}
