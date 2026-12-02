import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { studentActivity } from '@/lib/student-activity-store';

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 });
    if (session.role !== 'STUDENT') return NextResponse.json({ error: 'Раздел доступен ученикам.' }, { status: 403 });
    const [profile, activity] = await Promise.all([
      db.user.findUnique({ where: { id: session.userId }, select: { dailyStudyGoal: true } }),
      studentActivity(session.userId),
    ]);
    if (!profile) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 });
    return NextResponse.json({ ...activity, goal: profile.dailyStudyGoal }, { headers: { 'Cache-Control': 'private, no-store' } });
  } catch {
    console.error('Student activity unavailable');
    return NextResponse.json({ error: 'Не удалось загрузить активность.' }, { status: 500 });
  }
}
