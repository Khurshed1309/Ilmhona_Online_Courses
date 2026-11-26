import { matchesPythonOutput } from './python-output.cjs';
import { spawn, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import type { RunResult, TestCase, TestResult } from './cpp-runner';

const MAX_CONCURRENT = 2;
const STARTUP_LIMIT_MS = 24_000;
const IDLE_LIMIT_MS = 20_000;
const MAX_RUNS_PER_WORKER = 16;

interface PythonWorker {
  child: ChildProcess;
  runs: number;
  idleTimer?: ReturnType<typeof setTimeout>;
}

const runnerState = globalThis as typeof globalThis & {
  ilmhonaPythonRuns?: number;
  ilmhonaIdlePythonWorker?: PythonWorker;
  ilmhonaCppActive?: boolean;
};
runnerState.ilmhonaPythonRuns ??= 0;

export function pythonRunnerBusy(): boolean {
  return (runnerState.ilmhonaPythonRuns ?? 0) >= (runnerState.ilmhonaCppActive ? 1 : MAX_CONCURRENT);
}

const executionStatuses = new Set(['SUCCESS', 'COMPILATION_ERROR', 'TIME_LIMIT_EXCEEDED', 'RUNTIME_ERROR']);
type PythonRunResult = RunResult & { output: string; stderr: string; startupTimeMs?: number };
type PythonOutput = Omit<PythonRunResult, 'executionTimeMs' | 'startupTimeMs'>;

function takeWorker(): PythonWorker {
  const idle = runnerState.ilmhonaIdlePythonWorker;
  if (idle) {
    runnerState.ilmhonaIdlePythonWorker = undefined;
    clearTimeout(idle.idleTimer);
    if (idle.child.connected && idle.child.exitCode === null) {
      idle.child.ref();
      idle.child.channel?.ref();
      return idle;
    }
  }

  const child = spawn(process.execPath, [
    '--max-old-space-size=96',
    '--wasm-max-mem-pages=2048',
    '--liftoff-only',
    path.join(process.cwd(), 'scripts/python-sandbox.mjs'),
  ], {
    env: { NODE_ENV: 'production' },
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    windowsHide: true,
  });
  // An idle worker can also terminate before the next request arrives.
  child.on('error', error => console.error('Python worker process failed', { code: (error as NodeJS.ErrnoException).code }));
  return { child, runs: 0 };
}

function releaseWorker(worker: PythonWorker, reusable: boolean) {
  if (!reusable || !worker.child.connected || worker.runs >= MAX_RUNS_PER_WORKER || runnerState.ilmhonaIdlePythonWorker) {
    worker.child.kill('SIGKILL');
    return;
  }
  runnerState.ilmhonaIdlePythonWorker = worker;
  worker.child.unref();
  worker.child.channel?.unref();
  worker.idleTimer = setTimeout(() => {
    runnerState.ilmhonaIdlePythonWorker = undefined;
    worker.child.kill('SIGKILL');
  }, IDLE_LIMIT_MS);
  worker.idleTimer.unref();
}

export function runPythonCode(code: string, input: string, timeLimitMs = 4500): Promise<PythonRunResult> {
  const requestedAt = Date.now();
  const unavailable = (error: string): PythonOutput => ({ status: 'RUNTIME_ERROR', output: '', stderr: '', error });
  let worker: PythonWorker;
  try {
    worker = takeWorker();
  } catch {
    console.error('Unable to start the Python worker');
    return Promise.resolve({
      ...unavailable('Не удалось запустить среду Python.'), executionTimeMs: 0,
    });
  }
  runnerState.ilmhonaPythonRuns = (runnerState.ilmhonaPythonRuns ?? 0) + 1;
  worker.runs++;
  const { child } = worker;

  return new Promise(resolve => {
    let runningAt: number | undefined;
    let finished = false;
    let timer = setTimeout(() => {
      console.error('Python worker did not finish startup', { limitMs: STARTUP_LIMIT_MS });
      finish(unavailable('Среда Python не успела подготовиться. Попробуйте запустить код ещё раз.'));
    }, STARTUP_LIMIT_MS);

    function finish(result: PythonOutput, reusable = false) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      child.off('message', receive);
      child.off('disconnect', disconnected);
      runnerState.ilmhonaPythonRuns = (runnerState.ilmhonaPythonRuns ?? 1) - 1;
      releaseWorker(worker, reusable);
      const now = Date.now();
      resolve({
        ...result,
        startupTimeMs: (runningAt ?? now) - requestedAt,
        executionTimeMs: runningAt === undefined ? 0 : now - runningAt,
      });
    }

    function disconnected() {
      console.error('Python worker disconnected during a run');
      finish(unavailable('Среда выполнения Python завершилась с ошибкой.'));
    }

    function receive(message: unknown) {
      if (!message || typeof message !== 'object') return;
      if ('type' in message && message.type === 'running' && runningAt === undefined) {
        runningAt = Date.now();
        clearTimeout(timer);
        timer = setTimeout(() => finish({ status: 'TIME_LIMIT_EXCEEDED', output: '', stderr: '' }), timeLimitMs);
        return;
      }
      if ('type' in message && message.type === 'result' && 'result' in message) {
        const data = message.result as Partial<PythonOutput> | null;
        if (data && data.status && executionStatuses.has(data.status)
          && typeof data.output === 'string' && typeof data.stderr === 'string') {
          finish({
            status: data.status,
            output: data.output,
            stderr: data.stderr,
            ...(typeof data.error === 'string' ? { error: data.error } : {}),
            ...(typeof data.compilerOutput === 'string' ? { compilerOutput: data.compilerOutput } : {}),
          }, runningAt !== undefined);
          return;
        }
      }
      console.error('Python worker returned an invalid result');
      finish(unavailable('Не удалось прочитать результат Python.'));
    }

    child.on('message', receive);
    child.once('disconnect', disconnected);
    child.send({ code, input }, (error) => {
      if (error && !finished) disconnected();
    });
  });
}

async function meetsExerciseRules(code: string, rules: string[], timeLimitMs: number) {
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
`, '', timeLimitMs);
  if (checked.status !== 'SUCCESS' && /(?:Syntax|Indentation|Tab)Error:/.test(checked.stderr)) return null;
  return checked.status === 'SUCCESS' && checked.output === 'valid\n';
}

export async function submitPythonCode(
  code: string,
  tests: TestCase[],
  maxScore: number,
  timeLimitMs: number,
): Promise<RunResult> {
  const rules = tests.flatMap(test => test.codeRules ?? []);
  if (rules.length && (await meetsExerciseRules(code, rules, timeLimitMs)) === false) {
    return { status: 'WRONG_ANSWER', executionTimeMs: 0, score: 0, passedTests: 0,
      totalTests: tests.length, testResults: [],
      compilerOutput: 'Проверьте, что решение использует конструкции или объявляет функцию, которые указаны в оригинальном условии.' };
  }
  const testResults: TestResult[] = [];
  let executionTimeMs = 0;
  let passedTests = 0;
  let status: RunResult['status'] = 'ACCEPTED';
  for (const [index, test] of tests.entries()) {
    const run = await runPythonCode(code, test.input, timeLimitMs);
    executionTimeMs += run.executionTimeMs;
    if (run.status === 'COMPILATION_ERROR') {
      return { ...run, totalTests: tests.length, passedTests: 0, score: 0, executionTimeMs };
    }
    const passed = run.status === 'SUCCESS' && matchesPythonOutput(run.output ?? '', test.expectedOutput, test.numericAbsoluteTolerance, test.unorderedLines, test.ignoreFinalSpace, test.ignoreEmptyArtifact, test.numericRelativeTolerance);
    if (passed) passedTests++;
    else if (status === 'ACCEPTED' || status === 'WRONG_ANSWER') {
      status = run.status === 'SUCCESS' ? 'WRONG_ANSWER' : run.status;
    }
    testResults.push({
      testIndex: index + 1,
      isHidden: !!test.isHidden,
      input: test.isHidden ? '' : test.input,
      expected: test.isHidden ? '' : test.expectedOutput,
      actual: test.isHidden ? '' : run.output ?? '',
      error: test.isHidden ? undefined : run.stderr || run.error,
      passed,
      executionTimeMs: run.executionTimeMs,
    });
  }

  return {
    status, executionTimeMs, testResults, passedTests,
    totalTests: tests.length,
    score: Math.round(passedTests / tests.length * maxScore),
  };
}
