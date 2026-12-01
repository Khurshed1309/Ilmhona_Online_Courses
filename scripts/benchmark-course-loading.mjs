// Compare the previous dashboard's fetch pattern with the new summary API.
// This measures warmed HTTP requests on ONE running instance, not production
// before/after or browser rendering. Read-only, sequential rounds, no load test.
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
const base = process.env.ILMHONA_TEST_URL || 'http://127.0.0.1:3000';
const rounds = Number(process.env.ILMHONA_BENCH_ROUNDS || 12);
assert.ok(Number.isInteger(rounds) && rounds >= 3 && rounds <= 30, 'Use 3-30 rounds');
const headers = process.env.ILMHONA_TEST_COOKIE ? { cookie: process.env.ILMHONA_TEST_COOKIE } : {};
async function read(path, sample) {
  const response = await fetch(new URL(path, base), { headers, redirect: 'error', signal: AbortSignal.timeout(30000) });
  const body = await response.text();
  assert.ok(response.ok || (path === '/api/course' && response.status === 404) || (path === '/api/auth/me' && response.status === 401), path + ': ' + response.status);
  sample.requests++;
  sample.bytes += Buffer.byteLength(body);
  return JSON.parse(body);
}
async function previous(sample) {
  const [first] = await Promise.all([read('/api/course', sample), read('/api/auth/me', sample)]);
  assert.ok(Array.isArray(first.courses));
  await Promise.all(first.courses.filter(c => c.slug !== first.course?.slug)
    .map(c => read('/api/course?course=' + encodeURIComponent(c.slug), sample)));
}
async function optimized(sample) {
  const result = await read('/api/course/summary', sample);
  assert.ok(Array.isArray(result.courses) && result.courses.length > 0);
}
async function measure(fn) {
  const sample = { requests: 0, bytes: 0 };
  const start = performance.now();
  await fn(sample);
  return { ...sample, ms: performance.now() - start };
}
const before = [], after = [];
await measure(previous);
await measure(optimized);
for (let i = 0; i < rounds; i++) {
  if (i % 2 === 0) {
    before.push(await measure(previous));
    after.push(await measure(optimized));
  } else {
    after.push(await measure(optimized));
    before.push(await measure(previous));
  }
}
const percentile = (samples, q) => {
  const sorted = samples.map(x => x.ms).sort((a, b) => a - b);
  return Math.round(sorted[Math.ceil(q * sorted.length) - 1]);
};
const mean = (samples, key) => Math.round(samples.reduce((sum, s) => sum + s[key], 0) / samples.length);
const report = samples => ({
  requests: mean(samples, 'requests'),
  decodedJsonBytes: mean(samples, 'bytes'),
  p50Ms: percentile(samples, 0.5),
  p95Ms: percentile(samples, 0.95),
});
assert.ok(after.every(x => x.requests === 1));
assert.ok(mean(after, 'requests') < mean(before, 'requests'));
console.table({ previous: report(before), optimized: report(after) });
console.log('HTTP-only comparison on one instance; timings are informational, not a release gate.');
