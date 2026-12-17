import { runIsolatedBatch } from './execution-worker.ts';
import type { ExecutionProgress } from './execution-events';

export interface PythonFixture { name: string; content: string }

export interface TestCase {
  oopProbe?: boolean;
  fixtures?: PythonFixture[];
  functionName?: string;
  resultFile?: string;
  outputProperty?: string;
  seededSampling?: boolean;
  samplingTolerance?: number;
  exerciseVariables?: string[];
  sampleAssignments?: string;
  input: string;
  expectedOutput: string;
  isHidden?: boolean;
  numericAbsoluteTolerance?: number;
  unorderedLines?: boolean;
  ignoreFinalSpace?: boolean;
  normalizeHorizontalSpace?: boolean;
  compareListTokens?: boolean;
  ignoreEmptyArtifact?: boolean;
  numericRelativeTolerance?: number;
  codeRules?: string[];
  description?: string;
}

export interface TestResult {
  testIndex: number;
  failureType?: RunResult['status'];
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
  timings?: Record<string, number>;
}

const MAX_SOURCE_BYTES = 64 * 1024;
const MAX_INPUT_BYTES = 16 * 1024;
const MAX_TESTS = 32;
const COMPILE_TIMEOUT_MS = 40_000;
const GRADE_BUDGET_MS = 16_000;

export type ExecutionOptions = { owner?: string; progress?: ExecutionProgress; signal?: AbortSignal; publicTestResults?: boolean };

function normalizeOutput(str: string): string {
  return str.replace(/\r\n?/g, '\n').split('\n').map(line => line.trimEnd()).join('\n').trim();
}
const allowedSource = (code: string) => typeof code === 'string' && Buffer.byteLength(code) <= MAX_SOURCE_BYTES;
const allowedInput = (value: unknown): value is string =>
  typeof value === 'string' && Buffer.byteLength(value) <= MAX_INPUT_BYTES;

export async function runCppCode(code: string, customInput = '', options: ExecutionOptions = {}): Promise<RunResult> {
  if (!allowedSource(code)) return { status: 'RUNTIME_ERROR', error: 'Код C++ превышает 64 КБ.', executionTimeMs: 0 };
  if (!allowedInput(customInput)) return { status: 'RUNTIME_ERROR', error: 'Ввод C++ превышает 16 КБ.', executionTimeMs: 0 };
  const batch = await runIsolatedBatch('cpp', {
    ...options, code, inputs: [customInput], startupMs: COMPILE_TIMEOUT_MS,
    deadlineMs: COMPILE_TIMEOUT_MS + 4000, perTestMs: 4000,
  });
  return { ...(batch.failure ?? batch.cases[0]), timings: batch.timings };
}

export async function submitCppCode(
  code: string,
  testCases: TestCase[],
  maxScore = 10,
  timeLimitMs = 2000,
  options: ExecutionOptions = {},
): Promise<RunResult> {
  const totals = { passedTests: 0, totalTests: testCases.length, score: 0 };
  if (!allowedSource(code) || !testCases.length || testCases.length > MAX_TESTS || testCases.some(test => !allowedInput(test.input))) {
    return { ...totals, status: 'RUNTIME_ERROR', error: 'Неверное количество или объём данных проверки C++.', executionTimeMs: 0 };
  }
  const batch = await runIsolatedBatch('cpp', {
    ...options, code, inputs: testCases.map(test => test.input), grading: true,
    startupMs: COMPILE_TIMEOUT_MS, gradingMs: GRADE_BUDGET_MS, deadlineMs: COMPILE_TIMEOUT_MS + GRADE_BUDGET_MS,
    perTestMs: Math.min(4000, Math.max(250, Number.isFinite(timeLimitMs) ? timeLimitMs : 2000)),
  });
  if (batch.failure && !batch.cases.length) return { ...batch.failure, ...totals, timings: batch.timings };
  let status: RunResult['status'] = 'ACCEPTED';
  let executionTimeMs = 0;
  let passedTests = 0;
  const results = batch.cases.map((run, index): TestResult => {
    const test = testCases[index];
    executionTimeMs += run.executionTimeMs;
    const passed = run.status === 'SUCCESS' && normalizeOutput(run.output ?? '') === normalizeOutput(test.expectedOutput);
    if (passed) passedTests++;
    else if (run.status !== 'SUCCESS') status = run.status;
    else if (status === 'ACCEPTED') status = 'WRONG_ANSWER';
    const isHidden = Boolean(test.isHidden && !options.publicTestResults);
    return {
      testIndex: index + 1, passed, isHidden,
      failureType: passed ? undefined : run.status === 'SUCCESS' ? 'WRONG_ANSWER' : run.status,
      input: isHidden ? '' : test.input, expected: isHidden ? '' : test.expectedOutput,
      actual: isHidden ? '' : run.output ?? '', description: isHidden ? undefined : test.description,
      error: isHidden ? undefined : run.stderr || run.error,
      executionTimeMs: run.executionTimeMs,
    };
  });
  return {
    ...totals, status: batch.failure?.status ?? status, executionTimeMs, testResults: results, passedTests,
    ...(batch.failure?.error ? { error: batch.failure.error } : {}),
    score: Math.round((passedTests / testCases.length) * maxScore), timings: batch.timings,
  };
}
