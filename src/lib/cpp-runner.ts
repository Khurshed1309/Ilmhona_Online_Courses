import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

export interface TestCase {
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
  numericAbsoluteTolerance?: number;
  unorderedLines?: boolean;
  ignoreFinalSpace?: boolean;
  ignoreEmptyArtifact?: boolean;
  numericRelativeTolerance?: number;
  codeRules?: string[];
  description?: string;
}

export interface TestResult {
  testIndex: number;
  passed: boolean;
  input: string;
  expected: string;
  actual: string;
  isHidden: boolean;
  description?: string;
  error?: string;
  executionTimeMs: number;
}

export interface RunResult {
  status: 'ACCEPTED' | 'WRONG_ANSWER' | 'COMPILATION_ERROR' | 'TIME_LIMIT_EXCEEDED' | 'RUNTIME_ERROR' | 'SUCCESS';
  output?: string;
  stderr?: string;
  error?: string;
  executionTimeMs: number;
  compilerOutput?: string;
  testResults?: TestResult[];
  passedTests?: number;
  totalTests?: number;
  score?: number;
}

const MAX_SOURCE_BYTES = 64 * 1024;
const MAX_INPUT_BYTES = 16 * 1024;
const MAX_TESTS = 32;
// A cold Clang module on a small instance can take longer to initialize than the program to compile.
const COMPILE_TIMEOUT_MS = 26_000;
const GRADE_BUDGET_MS = 16_000;
const state = globalThis as typeof globalThis & { ilmhonaCppActive?: boolean };

export function cppRunnerBusy() {
  return Boolean(state.ilmhonaCppActive);
}

const busy = (): RunResult => ({
  status: 'RUNTIME_ERROR',
  error: 'Среда C++ занята. Повторите запуск через несколько секунд.',
  executionTimeMs: 0,
});

function normalizeOutput(str: string): string {
  return str.replace(/\r\n?/g, '\n').split('\n').map(line => line.trimEnd()).join('\n').trim();
}

function runWorker(
  mode: 'compile' | 'run',
  artifact: string,
  payload: { code: string } | { input: string },
  timeout: number,
): Promise<RunResult> {
  const started = Date.now();
  return new Promise(resolve => {
    let deadlineExpired = false;
    const child = execFile(process.execPath, [
      '--max-old-space-size=96', '--wasm-max-mem-pages=2048',
      ...(mode === 'compile' ? ['--no-wasm-tier-up'] : []),
      path.join(process.cwd(), 'scripts/cpp-sandbox.mjs'), mode, artifact,
    ], {
      env: { NODE_ENV: 'production' },
      maxBuffer: 512 * 1024,
      windowsHide: true,
    }, (error, stdout) => {
      clearTimeout(timer);
      const elapsedMs = Date.now() - started;
      if (deadlineExpired && error?.signal === 'SIGKILL') {
        console.warn('[cpp-worker] deadline exceeded', { phase: mode, elapsedMs, limitMs: timeout });

        return resolve({
          status: 'TIME_LIMIT_EXCEEDED',
          error: mode === 'compile' ? 'Превышено время компиляции C++.' : 'Превышено время выполнения C++.',
          executionTimeMs: elapsedMs,
        });
      }
      if (!error) {
        try {
          const result = JSON.parse(stdout) as RunResult;
          if (['SUCCESS', 'COMPILATION_ERROR', 'RUNTIME_ERROR'].includes(result.status)) {
            if (mode === 'compile' && elapsedMs >= 10_000) console.info('[cpp-worker] slow compilation', { status: result.status, elapsedMs });
            return resolve(result);
          }
        } catch {
          // Treat missing or invalid worker messages as an execution failure.
        }
      }
      console.error('[cpp-worker] process failed', { phase: mode, elapsedMs,
        code: error?.code, signal: error?.signal, invalidResponse: !error });
      resolve({
        status: 'RUNTIME_ERROR',
        error: mode === 'compile' ? 'Не удалось запустить компилятор C++.' : 'Не удалось запустить программу в среде C++.',

        executionTimeMs: Date.now() - started,
      });
    });
    const timer = setTimeout(() => {
      deadlineExpired = child.kill('SIGKILL');
    }, timeout);
    timer.unref();
    child.stdin?.on('error', () => undefined);
    child.stdin?.end(JSON.stringify(payload));
  });
}

async function withArtifact(
  code: string,
  execute: (artifact: string) => Promise<RunResult>,
): Promise<RunResult> {
  if (typeof code !== 'string' || Buffer.byteLength(code) > MAX_SOURCE_BYTES) {
    return { status: 'RUNTIME_ERROR', error: 'Код C++ превышает 64 КБ.', executionTimeMs: 0 };
  }
  if (cppRunnerBusy()) return busy();
  state.ilmhonaCppActive = true;
  let folder: string | undefined;
  try {
    folder = await mkdtemp(path.join(os.tmpdir(), 'ilmhona-cpp-'));
    const artifact = path.join(folder, 'program.wasm');
    const compilation = await runWorker('compile', artifact, { code }, COMPILE_TIMEOUT_MS);
    if (compilation.status !== 'SUCCESS') return compilation;
    return await execute(artifact);
  } catch {
    return { status: 'RUNTIME_ERROR', error: 'Не удалось подготовить код C++ к запуску.', executionTimeMs: 0 };
  } finally {
    if (folder) await rm(folder, { recursive: true, force: true }).catch(() => undefined);
    state.ilmhonaCppActive = false;
  }
}

const allowedInput = (value: unknown): value is string =>
  typeof value === 'string' && Buffer.byteLength(value) <= MAX_INPUT_BYTES;

export async function runCppCode(code: string, customInput = ''): Promise<RunResult> {
  if (!allowedInput(customInput)) {
    return { status: 'RUNTIME_ERROR', error: 'Ввод C++ превышает 16 КБ.', executionTimeMs: 0 };
  }
  return withArtifact(code, artifact => runWorker('run', artifact, { input: customInput }, 4000));
}

export async function submitCppCode(
  code: string,
  testCases: TestCase[],
  maxScore = 10,
  timeLimitMs = 2000,
): Promise<RunResult> {
  if (!testCases.length || testCases.length > MAX_TESTS || testCases.some(test => !allowedInput(test.input))) {
    return {
      status: 'RUNTIME_ERROR', error: 'Неверное количество или объём тестов C++.',
      executionTimeMs: 0, passedTests: 0, totalTests: testCases.length, score: 0,
    };
  }

  const graded = await withArtifact(code, async artifact => {
    const results: TestResult[] = [];
    let passedTests = 0;
    let executionTimeMs = 0;
    let status: RunResult['status'] = 'ACCEPTED';
    const deadline = Date.now() + GRADE_BUDGET_MS;
    const perTest = Math.min(4000, Math.max(250, Number.isFinite(timeLimitMs) ? timeLimitMs : 2000));
    for (const [index, test] of testCases.entries()) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        status = 'TIME_LIMIT_EXCEEDED';
        break;
      }
      const run = await runWorker('run', artifact, { input: test.input }, Math.ceil(Math.min(perTest, remaining)));
      executionTimeMs += run.executionTimeMs;
      const passed = run.status === 'SUCCESS' && normalizeOutput(run.output ?? '') === normalizeOutput(test.expectedOutput);
      if (passed) passedTests++;
      else if (run.status !== 'SUCCESS') status = run.status;
      else if (status === 'ACCEPTED') status = 'WRONG_ANSWER';

      const isHidden = Boolean(test.isHidden);
      results.push({
        testIndex: index + 1, passed, isHidden,
        input: isHidden ? '' : test.input,
        expected: isHidden ? '' : test.expectedOutput,
        actual: isHidden ? '' : run.output ?? '',
        description: isHidden ? undefined : test.description,
        error: isHidden ? undefined : run.stderr || run.error,
        executionTimeMs: run.executionTimeMs,
      });
      if (run.status === 'TIME_LIMIT_EXCEEDED') break;
    }

    return {
      status, executionTimeMs, testResults: results, passedTests, totalTests: testCases.length,
      score: Math.round((passedTests / testCases.length) * maxScore),
    };
  });
  return { passedTests: 0, totalTests: testCases.length, score: 0, ...graded };
}
