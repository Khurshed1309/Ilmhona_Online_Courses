import { execFile } from 'node:child_process';
import path from 'node:path';
import type { RunResult, TestCase, TestResult } from './cpp-runner';

const MAX_CONCURRENT = 2;
const runnerState = globalThis as typeof globalThis & { ilmhonaPythonRuns?: number };
runnerState.ilmhonaPythonRuns ??= 0;

export function pythonRunnerBusy(): boolean {
  return (runnerState.ilmhonaPythonRuns ?? 0) >= MAX_CONCURRENT;
}

export function runPythonCode(code: string, input: string, timeLimitMs = 2000): Promise<RunResult> {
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
      maxBuffer: 512 * 1024,
      windowsHide: true,
    }, (error, stdout) => {
      runnerState.ilmhonaPythonRuns = (runnerState.ilmhonaPythonRuns ?? 1) - 1;
      const executionTimeMs = Date.now() - start;
      if (error) {
        resolve(error.killed && typeof error.code !== 'string'
          ? { status: 'TIME_LIMIT_EXCEEDED', executionTimeMs }
          : { status: 'RUNTIME_ERROR', error: 'Среда выполнения Python завершилась с ошибкой', executionTimeMs });
        return;
      }
      try {
        resolve({ ...JSON.parse(stdout), executionTimeMs });
      } catch {
        resolve({ status: 'RUNTIME_ERROR', error: 'Не удалось прочитать результат Python', executionTimeMs });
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
      error: test.isHidden ? undefined : run.error,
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
