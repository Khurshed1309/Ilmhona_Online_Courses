import { NextResponse } from 'next/server';
import { runCppCode } from '@/lib/cpp-runner';
import { getCurrentUser } from '@/lib/auth';
import { pythonRunnerBusy, runPythonCode } from '@/lib/python-runner';

export async function POST(req: Request) {
  try {
    const { code, input = '', language = 'cpp' } = await req.json();

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Код программы не передан' },
        { status: 400 }
      );
    }

    if (language === 'python') {
      if (!await getCurrentUser()) {
        return NextResponse.json({ error: 'Войдите, чтобы запустить Python' }, { status: 401 });
      }
      if (typeof input !== 'string' || Buffer.byteLength(input) > 16_384 || Buffer.byteLength(code) > 65_536) {
        return NextResponse.json({ error: 'Слишком большой код или ввод' }, { status: 400 });
      }
      if (pythonRunnerBusy()) {
        return NextResponse.json({ error: 'Редактор занят. Повторите запуск через несколько секунд.' }, { status: 429 });
      }
      return NextResponse.json(await runPythonCode(code, input));
    }

    // Safety checks against unsafe headers or dangerous commands
    if (code.includes('#include <windows.h>') && (code.includes('system(') || code.includes('ShellExecute'))) {
      return NextResponse.json({
        status: 'RUNTIME_ERROR',
        error: 'Использование системных вызовов ОС запрещено политикой безопасности песочницы.',
        executionTimeMs: 0,
      });
    }

    const result = await runCppCode(code, input);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { error: `Ошибка выполнения: ${error.message}` },
      { status: 500 }
    );
  }
}

