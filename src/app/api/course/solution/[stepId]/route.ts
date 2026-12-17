import { NextResponse } from 'next/server';

export function GET() {
  return NextResponse.json({ error: 'Эталонный код не публикуется. Посмотрите данные и результаты тестов в редакторе.' },
    { status: 404, headers: { 'Cache-Control': 'private, no-store' } });
}
