import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { runPythonCode } from '../src/lib/python-runner.ts';

const location = new URL('../src/data/stepik-58852/', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('short-answer-verification.json', location), 'utf8'));
const keys = {};
for (const [id, step] of Object.entries(manifest)) {
  const result = await runPythonCode(step.code, step.stdin, id === '1056433' ? 15_000 : 2500);
  assert.equal(result.status, 'SUCCESS', id + ' ' + result.stderr);
  const output = result.output.replace(/\r\n/g, '\n').replace(/\n$/, '');
  let key = output;
  if (step.operation === 'splitlines') key = output.split('\n').length.toString();
  if (step.operation === 'exact-lines') key = output.split('\n').filter(line => line === step.needle).length.toString();
  if (step.operation === 'occurrences') key = (output.split(step.needle).length - 1).toString();
  if (step.kind === 'number') assert.match(key, /^-?\d+(\.\d+)?$/, id);
  keys[id] = { interaction: { kind: step.kind }, accepted: [key], comparison: step.comparison };
}
assert.equal(Object.keys(keys).length, 107);
const file = new URL('verified-short-answers.json', location);
const verified = JSON.stringify(keys, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(file, verified);
else assert.equal(readFileSync(file, 'utf8'), verified);
console.log('WASI: 71 текстовый и 36 числовых ключей подтверждены.');
