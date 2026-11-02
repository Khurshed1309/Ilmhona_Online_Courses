import fs from 'fs';
import path from 'path';
import os from 'os';
import { spawn } from 'child_process';
import crypto from 'crypto';

export interface TestCase {
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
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
  error?: string;
  executionTimeMs: number;
  compilerOutput?: string;
  testResults?: TestResult[];
  passedTests?: number;
  totalTests?: number;
  score?: number;
}

const isWin = process.platform === 'win32';
let COMPILER_PATH = process.env.CPP_COMPILER_PATH || (isWin ? 'C:\\mingw64\\bin\\g++.exe' : 'g++');
// Safe fallback if running in Linux container but .env had Windows path
if (!isWin && (COMPILER_PATH.includes('\\') || /^[a-zA-Z]:/.test(COMPILER_PATH))) {
  COMPILER_PATH = 'g++';
}
const exeExtension = isWin ? '.exe' : '';

// Helper to normalize strings for comparison (trim trailing whitespace, CRLF vs LF)
function normalizeOutput(str: string): string {
  return str
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map(line => line.trimEnd())
    .join('\n')
    .trim();
}

/**
 * Compiles C++ source code in a sandbox directory
 */
async function compileCode(sourcePath: string, exePath: string): Promise<{ success: boolean; output: string }> {
  return new Promise((resolve) => {
    const args = [
      '-std=c++17',
      '-O2',
      '-Wall',
      '-fdiagnostics-color=never',
      sourcePath,
      '-o',
      exePath
    ];

    let stdout = '';
    let stderr = '';

    const proc = spawn(COMPILER_PATH, args, {
      windowsHide: true,
      timeout: 10000,
    });

    proc.stdout.on('data', (d) => { stdout += d.toString('utf8'); });
    proc.stderr.on('data', (d) => { stderr += d.toString('utf8'); });

    proc.on('error', (err) => {
      resolve({
        success: false,
        output: `Ошибка запуска компилятора: ${err.message}. Проверьте наличие C++ компилятора.`
      });
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve({ success: true, output: stdout || stderr });
      } else {
        resolve({ success: false, output: stderr || stdout || `Ошибка компиляции с кодом ${code}` });
      }
    });
  });
}

/**
 * Runs the compiled binary with given stdin and timeout
 */
async function executeBinary(
  exePath: string,
  input: string = '',
  timeoutMs: number = 3000
): Promise<{
  success: boolean;
  output: string;
  error?: string;
  isTimeout: boolean;
  executionTimeMs: number;
}> {
  return new Promise((resolve) => {
    const startTime = Date.now();
    let stdout = '';
    let stderr = '';
    let isTimeout = false;

    const proc = spawn(exePath, [], {
      windowsHide: true,
    });

    const timer = setTimeout(() => {
      isTimeout = true;
      try {
        proc.kill('SIGKILL');
      } catch {
        // ignore
      }
    }, timeoutMs);

    proc.stdout.on('data', (d) => {
      // Limit stdout buffer to 500KB to prevent memory exhaustion
      if (stdout.length < 500000) {
        stdout += d.toString('utf8');
      }
    });

    proc.stderr.on('data', (d) => {
      if (stderr.length < 100000) {
        stderr += d.toString('utf8');
      }
    });

    if (input) {
      try {
        proc.stdin.write(input);
        proc.stdin.end();
      } catch {
        // ignore write error
      }
    } else {
      proc.stdin.end();
    }

    proc.on('error', (err) => {
      clearTimeout(timer);
      const executionTimeMs = Date.now() - startTime;
      resolve({
        success: false,
        output: '',
        error: `Ошибка выполнения программы: ${err.message}`,
        isTimeout: false,
        executionTimeMs,
      });
    });

    proc.on('close', (code, signal) => {
      clearTimeout(timer);
      const executionTimeMs = Date.now() - startTime;

      if (isTimeout) {
        resolve({
          success: false,
          output: stdout,
          error: `Превышено ограничение времени выполнения (${timeoutMs} мс)`,
          isTimeout: true,
          executionTimeMs,
        });
        return;
      }

      if (code === 0) {
        resolve({
          success: true,
          output: stdout,
          error: stderr || undefined,
          isTimeout: false,
          executionTimeMs,
        });
      } else {
        resolve({
          success: false,
          output: stdout,
          error: stderr || `Программа завершилась с ошибкой (код возврата: ${code ?? signal})`,
          isTimeout: false,
          executionTimeMs,
        });
      }
    });
  });
}

/**
 * Runs user code once with custom input
 */
export async function runCppCode(code: string, customInput: string = ''): Promise<RunResult> {
  const runId = crypto.randomBytes(8).toString('hex');
  const tempDir = path.join(os.tmpdir(), `cpp_runner_${runId}`);

  try {
    fs.mkdirSync(tempDir, { recursive: true });
    const sourcePath = path.join(tempDir, 'main.cpp');
    const exePath = path.join(tempDir, `main${exeExtension}`);

    fs.writeFileSync(sourcePath, code, 'utf8');

    // 1. Compile
    const compileRes = await compileCode(sourcePath, exePath);
    if (!compileRes.success) {
      return {
        status: 'COMPILATION_ERROR',
        compilerOutput: compileRes.output,
        executionTimeMs: 0,
        output: '',
      };
    }

    // 2. Execute
    const execRes = await executeBinary(exePath, customInput, 4000);

    if (execRes.isTimeout) {
      return {
        status: 'TIME_LIMIT_EXCEEDED',
        error: execRes.error,
        executionTimeMs: execRes.executionTimeMs,
        output: execRes.output,
      };
    }

    if (!execRes.success) {
      return {
        status: 'RUNTIME_ERROR',
        error: execRes.error,
        executionTimeMs: execRes.executionTimeMs,
        output: execRes.output,
      };
    }

    return {
      status: 'SUCCESS',
      output: execRes.output,
      error: execRes.error,
      executionTimeMs: execRes.executionTimeMs,
    };
  } catch (err: any) {
    return {
      status: 'RUNTIME_ERROR',
      error: `Внутренняя ошибка сервиса исполнения: ${err.message}`,
      executionTimeMs: 0,
    };
  } finally {
    // Cleanup temporary files
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

/**
 * Submits user code against a suite of test cases
 */
export async function submitCppCode(
  code: string,
  testCases: TestCase[],
  maxScore: number = 10,
  timeLimitMs: number = 2000
): Promise<RunResult> {
  const runId = crypto.randomBytes(8).toString('hex');
  const tempDir = path.join(os.tmpdir(), `cpp_submit_${runId}`);

  try {
    fs.mkdirSync(tempDir, { recursive: true });
    const sourcePath = path.join(tempDir, 'main.cpp');
    const exePath = path.join(tempDir, `main${exeExtension}`);

    fs.writeFileSync(sourcePath, code, 'utf8');

    // 1. Compile
    const compileRes = await compileCode(sourcePath, exePath);
    if (!compileRes.success) {
      return {
        status: 'COMPILATION_ERROR',
        compilerOutput: compileRes.output,
        executionTimeMs: 0,
        passedTests: 0,
        totalTests: testCases.length,
        score: 0,
      };
    }

    // 2. Run all test cases
    const results: TestResult[] = [];
    let passedCount = 0;
    let totalExecTime = 0;
    let finalStatus: RunResult['status'] = 'ACCEPTED';

    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const exec = await executeBinary(exePath, tc.input, timeLimitMs);
      totalExecTime += exec.executionTimeMs;

      if (exec.isTimeout) {
        results.push({
          testIndex: i + 1,
          passed: false,
          input: tc.isHidden ? '[Скрытый тест]' : tc.input,
          expected: tc.isHidden ? '[Скрытый тест]' : tc.expectedOutput,
          actual: '',
          isHidden: !!tc.isHidden,
          description: tc.description,
          error: 'Превышено ограничение по времени (Time Limit Exceeded)',
          executionTimeMs: exec.executionTimeMs,
        });
        if (finalStatus === 'ACCEPTED') finalStatus = 'TIME_LIMIT_EXCEEDED';
        break; // Stop on first fatal timeout
      }

      if (!exec.success) {
        results.push({
          testIndex: i + 1,
          passed: false,
          input: tc.isHidden ? '[Скрытый тест]' : tc.input,
          expected: tc.isHidden ? '[Скрытый тест]' : tc.expectedOutput,
          actual: exec.output,
          isHidden: !!tc.isHidden,
          description: tc.description,
          error: exec.error || 'Ошибка во время выполнения (Runtime Error)',
          executionTimeMs: exec.executionTimeMs,
        });
        if (finalStatus === 'ACCEPTED') finalStatus = 'RUNTIME_ERROR';
        continue;
      }

      const normActual = normalizeOutput(exec.output);
      const normExpected = normalizeOutput(tc.expectedOutput);
      const isPassed = normActual === normExpected;

      if (isPassed) {
        passedCount++;
      } else if (finalStatus === 'ACCEPTED') {
        finalStatus = 'WRONG_ANSWER';
      }

      results.push({
        testIndex: i + 1,
        passed: isPassed,
        input: tc.isHidden ? '[Скрытый тест]' : tc.input,
        expected: tc.isHidden ? '[Скрытый тест]' : tc.expectedOutput,
        actual: tc.isHidden && !isPassed ? '[Вывод скрыт]' : exec.output,
        isHidden: !!tc.isHidden,
        description: tc.description,
        executionTimeMs: exec.executionTimeMs,
      });
    }

    const calculatedScore = testCases.length > 0
      ? Math.round((passedCount / testCases.length) * maxScore)
      : 0;

    return {
      status: passedCount === testCases.length ? 'ACCEPTED' : finalStatus,
      passedTests: passedCount,
      totalTests: testCases.length,
      score: calculatedScore,
      executionTimeMs: totalExecTime,
      testResults: results,
    };
  } catch (err: any) {
    return {
      status: 'RUNTIME_ERROR',
      error: `Ошибка автоматической проверки: ${err.message}`,
      executionTimeMs: 0,
      passedTests: 0,
      totalTests: testCases.length,
      score: 0,
    };
  } finally {
    try {
      fs.rmSync(tempDir, { recursive: true, force: true });
    } catch {
      // ignore
    }
  }
}

