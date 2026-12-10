import assert from 'node:assert/strict';
import { functionExerciseCode } from './python-function-exercise.cjs';
import { runPythonCode, submitPythonCode } from '../src/lib/python-runner.ts';

const solution = 'def combine(values, *, sep=" "): return sep.join(map(str, values))';
const functionName = 'combine';
const cases = [
  {input:'print(combine((1, "кот"), sep="|"))',expectedOutput:'1|кот',functionName},
  {input:'print(combine(["a", "b"]))',expectedOutput:'a b',functionName},
  {input:'print(combine([], sep=","))',expectedOutput:'',functionName,isHidden:true},
];
const result = await submitPythonCode(solution, cases, 1, 2500);
assert.equal(result.status, 'ACCEPTED');
assert.equal(result.passedTests, cases.length);
const wrong = await submitPythonCode(solution.replace('sep.join','" ".join'), cases, 1, 2500);
assert.equal(wrong.status, 'WRONG_ANSWER');
const publicRun = await runPythonCode(solution, cases[0].input, 2500, {functionName});
assert.equal(publicRun.output, '1|кот\n');
const unsupported = await runPythonCode(solution, 'print(combine(["a" + "b"]))', 2500, {functionName});
assert.equal(unsupported.status, 'RUNTIME_ERROR');
assert.throws(() => functionExerciseCode(solution, 'combine()'));
const ordinary = await runPythonCode('print(input())','обычный запуск',2500);
assert.equal(ordinary.output,'обычный запуск\n');
console.log('WASI function calls, normal execution and literal-only input verified.');

const dataRun = await runPythonCode('print(sum(numbers))','numbers = [2, 5, -1]',2500,{exerciseVariables:['numbers']});
assert.equal(dataRun.output, '6\n');
const wrongVariable = await runPythonCode('print(sum(numbers))','values = [2, 5, -1]',2500,{exerciseVariables:['numbers']});
assert.equal(wrongVariable.status, 'RUNTIME_ERROR');

const scaffold = 'numbers = [99]';
const scaffoldRun = await runPythonCode(scaffold+'\nprint(sum(numbers))','numbers = [5, 7]',2500,{exerciseVariables:['numbers'],sampleAssignments:scaffold});
assert.equal(scaffoldRun.output, '12\n');
const fileProgram = 'def copy(name):\n    with open(name) as data, open("output.txt", "w") as out: out.write(data.read())';
const fromFile = await runPythonCode(fileProgram,
  'copy("start.txt")\nwith open("output.txt") as f:\n    print(f.read())',2500,
  {functionName:'copy',resultFile:'output.txt',fixtures:[{name:'start.txt',content:'Олма'}]});
assert.equal(fromFile.output,'Олма\n');
