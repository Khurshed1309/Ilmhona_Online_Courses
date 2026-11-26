import { NextResponse } from 'next/server';
import { cppRunnerBusy, runCppCode } from '@/lib/cpp-runner';
import { getCurrentUser } from '@/lib/auth';
import { pythonRunnerBusy, runPythonCode } from '@/lib/python-runner';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  try {
    if (!await getCurrentUser()) {
      return NextResponse.json({ error: 'Войдите, чтобы запустить код.' }, { status: 401 });
    }

    let request;
    try {
      request = await req.json();
    } catch {
      return NextResponse.json({ error: 'Не удалось прочитать запрос запуска.' }, { status: 400 });
    }
    if (!request || typeof request !== 'object' || Array.isArray(request)) {
      return NextResponse.json({ error: 'Некорректный запрос запуска.' }, { status: 400 });
    }
    const { code, input = '', language } = request;
    if (language !== 'python' && language !== 'cpp') {
      return NextResponse.json({ error: 'Выберите поддерживаемый язык.' }, { status: 400 });
    }
    if (typeof code !== 'string' || typeof input !== 'string') {
      return NextResponse.json({ error: 'Код и ввод должны быть текстом.' }, { status: 400 });
    }
    if (Buffer.byteLength(input) > 16_384 || Buffer.byteLength(code) > 65_536) {
      return NextResponse.json({ error: 'Слишком большой код или ввод.' }, { status: 400 });
    }

    if (language === 'python') {
      if (pythonRunnerBusy()) {
        return NextResponse.json({ error: 'Среда запуска занята. Повторите через несколько секунд.' }, { status: 429 });
      }
      return NextResponse.json(await runPythonCode(code, input));
    }
    if (cppRunnerBusy() || pythonRunnerBusy()) {
      return NextResponse.json({ error: 'Среда запуска занята. Повторите через несколько секунд.' }, { status: 429 });
    }
    return NextResponse.json(await runCppCode(code, input));
  } catch {
    return NextResponse.json({ error: 'Не удалось запустить программу. Повторите попытку.' }, { status: 500 });
  }
}
