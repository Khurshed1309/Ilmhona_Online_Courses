const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const worker = path.join(__dirname, 'python-sandbox.mjs');

function run(code, input = '') {
  const p = spawnSync(process.execPath, [
    '--max-old-space-size=96', '--wasm-max-mem-pages=2048', worker,
  ], { env: {}, input: JSON.stringify({ code, input }), encoding: 'utf8', timeout: 8000 });
  assert.ifError(p.error);
  assert.equal(p.status, 0, p.stderr);
  const result = JSON.parse(p.stdout);
  assert.equal(typeof result.output, 'string');
  assert.equal(typeof result.stderr, 'string');
  return result;
}

assert.deepEqual(run('print("Hello")\nprint(42)\nprint("Салом, мир!")'),
  { status: 'SUCCESS', output: 'Hello\n42\nСалом, мир!\n', stderr: '' });
assert.deepEqual(run('print(input())', 'Привет 🌍\n'),
  { status: 'SUCCESS', output: 'Привет 🌍\n', stderr: '' });
assert.deepEqual(run('import sys\nprint("answer")\nprint("notice", file=sys.stderr)'),
  { status: 'SUCCESS', output: 'answer\n', stderr: 'notice\n' });
const noInput = run("print(repr(input()))");
assert.equal(noInput.status, 'RUNTIME_ERROR');
assert.match(noInput.stderr, /EOFError/);
assert.deepEqual(run("print(repr(input()))", '\n'),
  { status: 'SUCCESS', output: "''\n", stderr: '' });
const runtimeError = run('print("before")\nraise ValueError("bad value")');
assert.equal(runtimeError.status, 'RUNTIME_ERROR');
assert.equal(runtimeError.output, 'before\n');
assert.match(runtimeError.stderr, /Traceback[\s\S]*ValueError: bad value/);
const syntaxError = run('print(');
assert.equal(syntaxError.status, 'COMPILATION_ERROR');
assert.match(syntaxError.stderr, /SyntaxError/);
for (const code of ['', 'pass', '# comment']) {
  assert.deepEqual(run(code), { status: 'SUCCESS', output: '', stderr: '' });
}
assert.equal(run('print()').output, '\n');
for (let i = 0; i < 4; i++) assert.equal(run(`print(${i})`).output, i + '\n');
const outputLimited = run('print("я" * 50000)');
assert.equal(outputLimited.status, 'RUNTIME_ERROR');
assert.match(outputLimited.error, /лимит/);
assert(Buffer.byteLength(outputLimited.output) <= 65_536);
console.log('Python worker: stdout, stdin, Unicode, stderr, traceback, syntax, empty/blank, repeated runs and output limits passed.');
