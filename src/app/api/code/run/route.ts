import { checkAuthLimit } from '@/lib/auth-limit';
import { readActiveCodeTests } from '@/lib/active-code-tests';
import { readStepik } from '@/lib/stepik';
import { NextResponse } from 'next/server';
import { databaseUnavailableResponse } from '@/lib/database-unavailable';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import { runCppCode, type TestCase } from '@/lib/cpp-runner';
import { db } from '@/lib/db';
import { publishedStepWhere } from '@/lib/published-study';
import { getCurrentUser } from '@/lib/auth';
import { runPythonCode } from '@/lib/python-runner';

import { executionQueue } from '@/lib/execution-queue';
import { executionResponse, executionJson } from '@/lib/execution-response';
import type { ExecutionProgress } from '@/lib/execution-events';

export const runtime = 'nodejs';

export function POST(req: Request) {
  return executionResponse(req, (progress, signal) => runCode(req, progress, signal));
}

async function runCode(req: Request, progress: ExecutionProgress, signal: AbortSignal) {
  const started = performance.now();
  try {
    progress({ stage: 'auth' });
    const user = await getCurrentUser();
    const auth = performance.now() - started;
    if (!user) {
      return NextResponse.json({ error: 'Войдите, чтобы запустить код.' }, { status: 401 });
    }

    if (['corporate', 'render'].includes(process.env.ILMHONA_DEPLOYMENT ?? '')) {
      const limited = await checkAuthLimit('execution', user.userId);
      if (limited) return limited;
    }

    let request;
    try {
      request = await readJson(req, 512 * 1024);
    } catch (error) {
      if (error instanceof RequestBodyTooLarge) {
        return NextResponse.json({ error: 'Превышен размер запроса.' }, { status: 413 });
      }
      return NextResponse.json({ error: 'Не удалось прочитать запрос запуска.' }, { status: 400 });
    }
    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      return NextResponse.json({ error: 'Некорректный запрос запуска.' }, { status: 400 });
    }
    const { code, input = '', language, expectedUserId, stepId } = request as Record<string, unknown>;
    if (expectedUserId !== undefined && expectedUserId !== user.userId) {
      return NextResponse.json({ error: 'Аккаунт изменился. Обновите страницу.' }, { status: 409 });
    }
    if (language !== 'python' && language !== 'cpp') {
      return NextResponse.json({ error: 'Выберите поддерживаемый язык.' }, { status: 400 });
    }
    if (typeof code !== 'string' || typeof input !== 'string') {
      return NextResponse.json({ error: 'Код и ввод должны быть текстом.' }, { status: 400 });
    }
    if (Buffer.byteLength(input) > 16_384 || Buffer.byteLength(code) > 65_536) {
      return NextResponse.json({ error: 'Слишком большой код или ввод.' }, { status: 400 });
    }

    let fixtures: TestCase['fixtures'];
    let functionName: TestCase['functionName'];
    let resultFile: TestCase['resultFile'];
    let seededSampling: TestCase['seededSampling'];
    let sampleAssignments: TestCase['sampleAssignments'];
    let outputProperty: TestCase['outputProperty'];
    let exerciseVariables: TestCase['exerciseVariables'];
    if (language === 'python' && typeof stepId === 'string' && /^stepik-68343-step-[1-9][0-9]*$/.test(stepId)) {
      const step = await db.lessonStep.findFirst({
        where: { id: stepId, orderIndex: { gte: 0 }, stepType: 'CODE_PRACTICE', ...publishedStepWhere },
        select: { testCases: true, quizData: true },
      });
      const examplesOnly = readStepik(stepId, step?.quizData ?? null)?.grading === 'examples';
      const publicTests = readActiveCodeTests(step?.testCases, 0, examplesOnly);
      fixtures = publicTests.find(test => test.input.trim() === input.trim())?.fixtures;
      functionName = publicTests[0]?.functionName;
      resultFile = publicTests[0]?.resultFile;
      seededSampling = publicTests[0]?.seededSampling;
      sampleAssignments = publicTests[0]?.sampleAssignments;
      outputProperty = publicTests[0]?.outputProperty;
      exerciseVariables = publicTests[0]?.exerciseVariables;
    }
    const enqueued = performance.now();
    const response = await executionQueue.schedule(user.userId, signal, progress, async () => {
      const queue = performance.now() - enqueued;
      const options = { owner: user.userId, progress, signal };
      const result = await (language === 'python' ? runPythonCode(code, input || sampleAssignments || '', 4500, { ...options, fixtures, functionName, exerciseVariables, resultFile, outputProperty, sampleAssignments, seededSampling }) : runCppCode(code, input, options));
      return executionJson(result, { auth, queue, total: performance.now() - started });
    });
    return response ?? NextResponse.json({ error: 'Очередь запуска занята. Повторите через несколько секунд.' }, { status: 429 });
  } catch (error) {
    const unavailable = databaseUnavailableResponse(error);
    if (unavailable) return unavailable;
    return NextResponse.json({ error: 'Не удалось запустить программу. Повторите попытку.' }, { status: 500 });
  }
}
