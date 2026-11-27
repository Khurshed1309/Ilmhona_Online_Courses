import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { checkStepik } from '../src/lib/stepik.ts';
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
for (const [id, data] of Object.entries(keys)) {
  const [key] = data.accepted;
  const verified = { ...data, grading: 'verified' };
  const check = reply => checkStepik(verified, reply);
  assert.equal(check(key), true, id + ' exact');
  assert.equal(check(null), false, id + ' invalid type');
  assert.equal(check(''), key === '', id + ' empty');
  if (data.comparison === 'literal') {
    assert.equal(check(' ' + key + '\n'), true, id + ' outer whitespace');
    assert.equal(check(key + '0'), false, id + ' different digit sequence');
  } else if (data.comparison === 'hexadecimal') {
    assert.equal(check(key.toLowerCase()), true, id + ' case');
    assert.equal(check('0x' + key), false, id + ' unrequested prefix');
  } else if (data.interaction.kind === 'number') {
    assert.equal(check(key.replace('.', ',') + 'e0'), true, id + ' equivalent decimal');
    assert.equal(check(key + '0'), key.includes('.') || /^-?0$/.test(key), id + ' decimal vs integer extension');
    assert.equal(check(key + 'x'), false, id + ' invalid format');
    assert.equal(check(key === '0' ? '1' : '0'), false, id + ' wrong numeric value');
  } else {
    assert.equal(check(key.replaceAll('\n', '\r\n') + '\r\n'), true, id + ' CRLF and final newline');
    assert.equal(check(key + '\n\n'), false, id + ' extra line');
    assert.equal(check(key + ' x'), false, id + ' different text');
    if (key.toLowerCase() !== key) assert.equal(check(key.toLowerCase()), false, id + ' case');
  }
}
const numeric = { grading: 'verified', interaction: { kind: 'number' }, accepted: ['9007199254740993'] };
assert.equal(checkStepik(numeric, '9007199254740992'), false);
assert.equal(checkStepik(numeric, '90071992547409930e-1'), true);
const file = new URL('verified-short-answers.json', location);
const verified = JSON.stringify(keys, null, 2) + '\n';
if (process.argv.includes('--write')) writeFileSync(file, verified);
else assert.equal(readFileSync(file, 'utf8'), verified);
console.log('WASI: 71 текстовый и 36 числовых ключей подтверждены.');
