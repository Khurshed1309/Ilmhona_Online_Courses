import { execFile } from 'node:child_process';
import path from 'node:path';
import type { RunResult, TestCase, TestResult } from './cpp-runner';

const MAX_CONCURRENT = 2;
const runnerState = globalThis as typeof globalThis & { ilmhonaPythonRuns?: number; ilmhonaCppActive?: boolean };
runnerState.ilmhonaPythonRuns ??= 0;

export function pythonRunnerBusy(): boolean {
  return (runnerState.ilmhonaPythonRuns ?? 0) >= (runnerState.ilmhonaCppActive ? 1 : MAX_CONCURRENT);
}

const executionStatuses = new Set(['SUCCESS', 'COMPILATION_ERROR', 'TIME_LIMIT_EXCEEDED', 'RUNTIME_ERROR']);
type PythonRunResult = RunResult & { output: string; stderr: string };

export function runPythonCode(code: string, input: string, timeLimitMs = 4500): Promise<PythonRunResult> {
  const start = Date.now();
  runnerState.ilmhonaPythonRuns = (runnerState.ilmhonaPythonRuns ?? 0) + 1;
  return new Promise((resolve) => {
    const child = execFile(process.execPath, [
      '--max-old-space-size=96',
      '--wasm-max-mem-pages=2048',
      path.join(process.cwd(), 'scripts/python-sandbox.mjs'),
    ], {
      env: { NODE_ENV: 'production' },
      timeout: timeLimitMs,
      killSignal: 'SIGKILL',
      maxBuffer: 1024 * 1024,
      windowsHide: true,
    }, (error, stdout) => {
      runnerState.ilmhonaPythonRuns = (runnerState.ilmhonaPythonRuns ?? 1) - 1;
      const executionTimeMs = Date.now() - start;
      if (error) {
        resolve(error.killed && typeof error.code !== 'string'
          ? { status: 'TIME_LIMIT_EXCEEDED', output: '', stderr: '', executionTimeMs }
          : { status: 'RUNTIME_ERROR', output: '', stderr: '', error: 'Среда выполнения Python завершилась с ошибкой.', executionTimeMs });
        return;
      }
      try {
        const payload = JSON.parse(stdout);
        if (!payload || !executionStatuses.has(payload.status) ||
            typeof payload.output !== 'string' || typeof payload.stderr !== 'string') {
          throw new TypeError('Invalid Python execution response');
        }
        resolve({
          status: payload.status,
          output: payload.output,
          stderr: payload.stderr,
          ...(typeof payload.error === 'string' ? { error: payload.error } : {}),
          ...(typeof payload.compilerOutput === 'string' ? { compilerOutput: payload.compilerOutput } : {}),
          executionTimeMs,
        });
      } catch {
        resolve({ status: 'RUNTIME_ERROR', output: '', stderr: '', error: 'Не удалось прочитать результат Python.', executionTimeMs });
      }
    });
    child.stdin?.on('error', () => undefined);
    child.stdin?.end(JSON.stringify({ code, input }));
  });
}

const normalize = (text: string) => text.replace(/\r\n?/g, '\n').replace(/\n$/, '');

export async function submitPythonCode(
  code: string,
  tests: TestCase[],
  maxScore: number,
  timeLimitMs: number,
): Promise<RunResult> {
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
    const passed = run.status === 'SUCCESS' && normalize(run.output ?? '') === normalize(test.expectedOutput);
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
