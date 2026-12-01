import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { runPythonCode } from '../src/lib/python-runner.ts';

const cases = JSON.parse(execFileSync('python3', ['scripts/build-stepik-interactions.py', '--runtime-cases'], { encoding: 'utf8' }));
assert.ok(cases.length > 190);

const harness = `
import contextlib, io, json, sys
class ExcessiveLoop(Exception): pass
class BoundedOutput(io.StringIO):
    def write(self, text):
        if self.tell() + len(text) > 12000:
            raise ExcessiveLoop
        return super().write(text)
results = {}
for identity, code, stdin, _, count in json.loads(sys.stdin.readline()):
    output = BoundedOutput()
    previous = sys.stdin
    cycles = 0
    def limit(frame, event, arg):
        global cycles
        if event == 'line':
            cycles += 1
            if cycles > 20000:
                raise ExcessiveLoop
        return limit
    try:
        sys.stdin = io.StringIO(stdin + '\\n')
        with contextlib.redirect_stdout(output):
            sys.settrace(limit)
            try:
                exec(compile(code, '<lesson>', 'exec'), {'__name__': '__main__'})
            finally:
                sys.settrace(None)
    except ExcessiveLoop:
        answer = 'Цикл не завершится.'
    except Exception as exc:
        answer = 'Ошибка: ' + type(exc).__name__
    else:
        text = output.getvalue()
        answer = str(len(text.splitlines())) if count else (
            'Одна пустая строка.' if text == '\\n' else text.removesuffix('\\n') or 'Вывода нет.')
    finally:
        sys.stdin = previous
    results[identity] = answer
print(json.dumps(results, ensure_ascii=False))
`;
const result = await runPythonCode(harness, JSON.stringify(cases) + '\n', 10000);
assert.equal(result.status, 'SUCCESS', result.stderr);
const actual = JSON.parse(result.output);
const mismatches = cases.filter(([id, , , expected]) => actual[id] !== expected)
  .map(([id, , , expected]) => ({ id, expected, actual: actual[id] }));
assert.deepEqual(mismatches, []);
console.log(`Сверено ${cases.length} заданий с выводом программ в Python 3.11 WASI`);
