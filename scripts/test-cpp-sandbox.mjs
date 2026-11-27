import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runCppCode, submitCppCode } from '../src/lib/cpp-runner.ts';

const multilingual = [
  '#include <iostream>',
  '#include <string>',
  '#include <array>',
  'int main() {',
  '  std::array<int,2> a={8,5}; auto [x,y] = a;',
  '  std::string name; std::getline(std::cin, name);',
  '  int n; std::cin >> n;',
  '  for (char c : name) std::cout.put(c).flush();',
  '  std::cout << " " << x + y + n << "\\n";',
  '  std::cerr << "Пример диагностики\\n";',
  '}',
].join('\n');
const result = await runCppCode(multilingual, 'Мир ё\n10\n');
assert.equal(result.status, 'SUCCESS', JSON.stringify(result));
assert.equal(result.output, 'Мир ё 23\n');
assert.equal(result.stderr, 'Пример диагностики\n');

const noOutput = await runCppCode('int main() { return 0; }');
assert.equal(noOutput.status, 'SUCCESS', JSON.stringify(noOutput));
assert.equal(noOutput.output, '');

const invalid = await runCppCode('#include <iostream>\nint main() { std::cout << ; }');
assert.equal(invalid.status, 'COMPILATION_ERROR', JSON.stringify(invalid));
assert.match(invalid.compilerOutput ?? '', /error:/);
assert.equal(invalid.output, undefined);

const none = await runCppCode('#include <iostream>\nint main() { std::cout << "До ошибки"; std::cerr << "Диагностика"; return 1; }');
assert.equal(none.status, 'RUNTIME_ERROR', JSON.stringify(none));
assert.equal(none.output, 'До ошибки');
assert.equal(none.stderr, 'Диагностика');

const simple = '#include <iostream>\nint main() { int x; std::cin >> x; std::cout << x + 1; }';
const grade = await submitCppCode(simple, [
  { input: '5\n', expectedOutput: '6' },
  { input: '6\n', expectedOutput: '8', isHidden: true },
]);
assert.equal(grade.status, 'WRONG_ANSWER', JSON.stringify(grade));
assert.equal(grade.passedTests, 1);
assert.equal(grade.testResults[1].input, '');
assert.equal(grade.testResults[1].expected, '');
assert.equal(grade.testResults[1].actual, '');
assert.equal(grade.testResults[1].error, undefined);

const active = runCppCode('int main() { return 0; }');
const busy = await runCppCode('int main() { return 0; }');
assert.equal(busy.status, 'RUNTIME_ERROR');
assert.match(busy.error ?? '', /занята/);
assert.equal((await active).status, 'SUCCESS');
const endless = await runCppCode('int main() { volatile unsigned i = 0; for (;;) ++i; }');
assert.equal(endless.status, 'TIME_LIMIT_EXCEEDED', JSON.stringify(endless));
assert.match(endless.error ?? '', /выполнения C\+\+/);
console.log('Validated C++17, Unicode input/output, separated stderr, empty output, errors, grading, timeout, and concurrency.');

if (process.argv.includes('--smoke')) process.exit(0);

const coursePath = process.argv[2] ?? new URL('../src/data/curriculum-compiled.json', import.meta.url);
const curriculum = JSON.parse(await readFile(coursePath, 'utf8'));
for (const lesson of curriculum) {
  const sample = lesson.practiceTasks.find(task => task.solutionCode && task.testCases.length >= 2)
    ?? lesson.practiceTasks.find(task => task.solutionCode && task.testCases.length >= 1);
  const fallbackIndex = { 2: 0, 11: 0, 22: 3, 23: 0, 24: 2 }[lesson.lessonNum];
  const example = lesson.examples[fallbackIndex];
  assert(sample || example, lesson.title);
  const solution = await submitCppCode(sample?.solutionCode ?? example.code, sample?.testCases ?? [
    { input: '', expectedOutput: example.output },
  ]);
  assert.equal(solution.status, 'ACCEPTED', JSON.stringify({ lesson: lesson.title, exercise: (sample ?? example).title, solution }));
  console.log('Accepted:', lesson.lessonNum, (sample ?? example).id, solution.totalTests);
}
console.log('Passed one published exercise or example from each of the 24 C++ lessons.');
