import { NextResponse } from 'next/server';
export async function POST() {
  return NextResponse.json({ error: 'Коды групп больше не используются. Ученики добавляются автоматически.' }, { status: 410 });
}
