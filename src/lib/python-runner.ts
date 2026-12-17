import { expectedLessonOutput } from './lesson-test-suite.ts';
import { oopProbeCode } from '../../scripts/python-oop-probe.cjs';
import { functionExerciseCode, starterDataExerciseCode } from '../../scripts/python-function-exercise.cjs';
import { validateFixtures } from '../../scripts/python-fixtures.cjs';
import { matchesPythonProperties } from './python-output-properties.cjs';
import { matchesPythonOutput } from './python-output.cjs';
import { runIsolatedBatch } from './execution-worker.ts';
import type { ExecutionOptions, RunResult, TestCase, TestResult } from './cpp-runner';

const STARTUP_LIMIT_MS = 24_000;
const MIN_GRADE_BUDGET_MS = 18_000;
const MAX_GRADE_BUDGET_MS = 60_000;
const GRADE_BUDGET_PER_TEST_MS = 1_200;
type PythonRunResult = RunResult & { output: string; stderr: string; startupTimeMs?: number };

type ExerciseInput = Pick<TestCase, 'oopProbe' | 'functionName' | 'exerciseVariables' | 'resultFile' | 'outputProperty' | 'sampleAssignments' | 'seededSampling'>;

function scriptForExercise(code: string, exercise: ExerciseInput) {
  if (exercise.oopProbe) return oopProbeCode(code);
  if (exercise.functionName) return functionExerciseCode(code, exercise.functionName, exercise.resultFile, exercise.outputProperty === 'secret-friend');
  if (exercise.exerciseVariables) return starterDataExerciseCode(code, exercise.exerciseVariables, exercise.sampleAssignments);
  if (exercise.seededSampling) {
    const source = Buffer.from(code, 'utf8').toString('hex');
    return `import random, sys
trial = sys.stdin.read().strip()
if trial:
    random.seed(int(trial))
exec(compile(bytes.fromhex("${source}").decode("utf-8"), "/main.py", "exec"), {"__name__": "__main__"})
`;
  }
  return code;
}

export async function runPythonCode(code: string, input: string, timeLimitMs = 4500, options: ExecutionOptions & { fixtures?: TestCase['fixtures'] } & ExerciseInput = {}): Promise<PythonRunResult> {
  const { fixtures, functionName, exerciseVariables, resultFile, outputProperty, sampleAssignments, seededSampling, ...execution } = options;
  const batch = await runIsolatedBatch('python', {
    ...execution, code: scriptForExercise(code,{functionName,exerciseVariables,resultFile,outputProperty,sampleAssignments,seededSampling}), inputs: [input], fixtures: fixtures ? [fixtures] : undefined, startupMs: STARTUP_LIMIT_MS,
    deadlineMs: STARTUP_LIMIT_MS + timeLimitMs, perTestMs: timeLimitMs,
  });
  const run = batch.failure ?? batch.cases[0];
  const startupTimeMs = batch.timings.workerTotal === undefined ? undefined
    : Math.max(0, batch.timings.workerTotal - run.executionTimeMs);
  return { ...run, output: run.output ?? '', stderr: run.stderr ?? '', startupTimeMs, timings: batch.timings };
}

async function meetsExerciseRules(code: string, rules: string[], timeLimitMs: number, options: ExecutionOptions) {
  const encoded = Buffer.from(code).toString('hex');
  const ruleList = JSON.stringify(rules);
  const checked = await runPythonCode(`import ast
nodes = list(ast.walk(ast.parse(bytes.fromhex("${encoded}").decode("utf-8"))))
loops = sum(isinstance(n, ast.For) for n in nodes)
for rule in ${ruleList}:
    if rule.startswith("function:"):
        ok = any(isinstance(n, ast.FunctionDef) and n.name == rule[9:] for n in nodes)
    elif rule == "for1":
        ok = loops >= 1
    elif rule == "for3":
        ok = loops == 3
    elif rule in ("nested-for", "nested-while"):
        kind = ast.For if rule == "nested-for" else ast.While
        ok = any(any(isinstance(child, kind) and child is not node for child in ast.walk(node))
                 for node in nodes if isinstance(node, kind))
    elif rule == "sequence-print":
        ok = not any(isinstance(n, ast.Constant) and n.value == "4 8 15 16 23 42" for n in nodes)
        ok = ok and any(isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "print"
                        and (len(n.args) > 1 or any(isinstance(arg, ast.Starred) for arg in n.args)) for n in nodes)
    elif rule == "continue":
        ok = any(isinstance(n, ast.Continue) for n in nodes)
    elif rule == "listcomp":
        ok = any(isinstance(n, ast.ListComp) for n in nodes)
    elif rule == "slice":
        ok = any(isinstance(n, ast.Slice) for n in nodes)
    elif rule == "format":
        ok = any(isinstance(n, ast.Attribute) and n.attr == "format" for n in nodes)
    elif rule == "fstring":
        ok = any(isinstance(n, ast.JoinedStr) for n in nodes)
    elif rule == "set-difference":
        ok = any(isinstance(n, ast.BinOp) and isinstance(n.op, ast.Sub) or isinstance(n, ast.Attribute) and n.attr == "difference" for n in nodes)
    elif rule == "dict-output":
        ok = any(isinstance(n, (ast.Dict, ast.DictComp)) or isinstance(n, ast.Call) and isinstance(n.func, ast.Name) and n.func.id == "dict" for n in nodes)
    elif rule == "random-sampling":
        modules = {alias.asname or alias.name for n in nodes if isinstance(n, ast.Import) for alias in n.names if alias.name == "random"}
        draws = {"random", "uniform", "randrange", "randint", "getrandbits"}
        functions = {alias.asname or alias.name for n in nodes if isinstance(n, ast.ImportFrom) and n.module == "random" for alias in n.names if alias.name in draws}
        ok = any(isinstance(n, ast.Call) and (
            isinstance(n.func, ast.Attribute) and isinstance(n.func.value, ast.Name)
            and n.func.value.id in modules and n.func.attr in draws
            or isinstance(n.func, ast.Name) and n.func.id in functions
        ) for n in nodes)
    elif rule == "base":
        calls = {n.func.id for n in nodes if isinstance(n, ast.Call) and isinstance(n.func, ast.Name)}
        ok = {"bin", "oct", "hex"} <= calls
    else:
        ok = False
    if not ok:
        print("invalid")
        break
else:
    print("valid")
`, '', timeLimitMs, options);
  if (checked.status !== 'SUCCESS' && /(?:Syntax|Indentation|Tab)Error:/.test(checked.stderr)) return null;
  return checked.status === 'SUCCESS' && checked.output === 'valid\n';
}

export async function submitPythonCode(
  code: string,
  tests: TestCase[],
  maxScore: number,
  timeLimitMs: number,
  options: ExecutionOptions = {},
): Promise<RunResult> {
  const started = performance.now();
  const rules = tests.flatMap(test => test.codeRules ?? []);
  const totals = { score: 0, passedTests: 0, totalTests: tests.length, testResults: [] as TestResult[] };
  if (!tests.length || tests.length > 128) {
    return { ...totals, status: 'RUNTIME_ERROR', executionTimeMs: 0, error: 'Неверное количество тестов Python.' };
  }
  const { oopProbe, functionName, exerciseVariables, resultFile, outputProperty, sampleAssignments, seededSampling } = tests[0];
  const variableNames = JSON.stringify(exerciseVariables);
  if (!tests.every(test => test.oopProbe === oopProbe && test.functionName === functionName && test.resultFile === resultFile && test.outputProperty === outputProperty && test.sampleAssignments === sampleAssignments && test.seededSampling === seededSampling && JSON.stringify(test.exerciseVariables) === variableNames)) {
    return { ...totals, status: 'RUNTIME_ERROR', executionTimeMs: 0, error: 'Несогласованное имя функции в проверочных данных.' };
  }
  const fixtures = tests.some(test => test.fixtures !== undefined) ? tests.map(test => test.fixtures ?? []) : undefined;
  if (fixtures) {
    try {
      validateFixtures(fixtures, tests.length);
    } catch {
      return { ...totals, status: 'RUNTIME_ERROR', executionTimeMs: 0, error: 'Некорректные учебные файлы Python.' };
    }
  }
  if (rules.length && (await meetsExerciseRules(code, rules, timeLimitMs, options)) === false) {
    return { ...totals, status: 'WRONG_ANSWER', executionTimeMs: 0,
      compilerOutput: 'Проверьте, что решение использует конструкции или объявляет функцию, которые указаны в оригинальном условии.' };
  }
  const rulesMs = performance.now() - started;
  // Every case starts a fresh CPython instance, including on slow hosts.
  const gradingMs = Math.min(MAX_GRADE_BUDGET_MS, Math.max(MIN_GRADE_BUDGET_MS, tests.length * GRADE_BUDGET_PER_TEST_MS));
  const remaining = Math.max(1, STARTUP_LIMIT_MS + gradingMs - rulesMs);
  const batch = await runIsolatedBatch('python', {
    ...options, code: scriptForExercise(code,{oopProbe,functionName,exerciseVariables,resultFile,outputProperty,sampleAssignments,seededSampling}), inputs: tests.map(test => test.input), fixtures, grading: true,
    startupMs: Math.min(STARTUP_LIMIT_MS, remaining), deadlineMs: remaining,
    gradingMs, perTestMs: timeLimitMs,
  });
  const timings = { ...batch.timings, rules: Math.round(rulesMs) };
  if (batch.failure?.status === 'COMPILATION_ERROR' || (batch.failure && !batch.cases.length)) {
    return { ...batch.failure, ...totals, timings };
  }
  let executionTimeMs = 0;
  let passedTests = 0;
  let status: RunResult['status'] = 'ACCEPTED';
  const testResults = batch.cases.map((run, index): TestResult => {
    const test = tests[index];
    executionTimeMs += run.executionTimeMs;
    const output = run.output ?? '';
    const matches = (value: string) => matchesPythonOutput(value, test.expectedOutput, test.seededSampling ? test.samplingTolerance : test.numericAbsoluteTolerance,
      test.unorderedLines, test.ignoreFinalSpace, test.ignoreEmptyArtifact, test.numericRelativeTolerance,
      test.normalizeHorizontalSpace, test.compareListTokens);
    // Imported printed file examples omit the original file's final newline.
    const passed = run.status === 'SUCCESS' && (test.outputProperty
      ? matchesPythonProperties(output, { outputProperty: test.outputProperty, input: test.input, isHidden: test.isHidden, fixtures: test.fixtures ?? [] })
      : matches(output) || Boolean(test.resultFile && !test.isHidden && output.endsWith('\n\n') && matches(output.slice(0,-1))));
    if (passed) passedTests++;
    else if (status === 'ACCEPTED' || status === 'WRONG_ANSWER') {
      status = run.status === 'SUCCESS' ? 'WRONG_ANSWER' : run.status;
    }
    const isHidden = Boolean(test.isHidden && !options.publicTestResults);
    return {
      testIndex: index + 1, isHidden,
      failureType: passed ? undefined : run.status === 'SUCCESS' ? 'WRONG_ANSWER' : run.status,
      input: isHidden ? '' : test.input,
      expected: isHidden ? '' : options.publicTestResults ? expectedLessonOutput(test) : test.expectedOutput,
      actual: isHidden ? '' : run.output ?? '', error: isHidden ? undefined : run.stderr || run.error,
      passed, executionTimeMs: run.executionTimeMs,
    };
  });
  return {
    ...totals, status: batch.failure?.status ?? status, executionTimeMs, testResults, passedTests, timings,
    ...(batch.failure?.error ? { error: batch.failure.error } : {}),
    score: oopProbe && passedTests !== tests.length ? 0 : Math.round(passedTests / tests.length * maxScore),
  };
}
