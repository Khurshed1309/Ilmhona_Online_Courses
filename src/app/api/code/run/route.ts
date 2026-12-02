import { NextResponse } from 'next/server';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import { runCppCode } from '@/lib/cpp-runner';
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
    const { code, input = '', language, expectedUserId } = request as Record<string, unknown>;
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

    const enqueued = performance.now();
    const response = await executionQueue.schedule(user.userId, signal, progress, async () => {
      const queue = performance.now() - enqueued;
      const options = { owner: user.userId, progress, signal };
      const result = await (language === 'python' ? runPythonCode(code, input, 4500, options) : runCppCode(code, input, options));
      return executionJson(result, { auth, queue, total: performance.now() - started });
    });
    return response ?? NextResponse.json({ error: 'Очередь запуска занята. Повторите через несколько секунд.' }, { status: 429 });
  } catch {
    return NextResponse.json({ error: 'Не удалось запустить программу. Повторите попытку.' }, { status: 500 });
  }
}
