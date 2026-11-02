import { NextResponse } from 'next/server';
import { runCppCode } from '@/lib/cpp-runner';

export async function POST(req: Request) {
  try {
    const { code, input = '' } = await req.json();

    if (!code || typeof code !== 'string') {
      return NextResponse.json(
        { error: 'Код программы не передан' },
        { status: 400 }
      );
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

