import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 });
    const body = await readJson(request, 8192);
    if (body === null || typeof body !== 'object' || Array.isArray(body)) {
      return NextResponse.json({ error: 'Проверьте данные профиля.' }, { status: 400 });
    }
    const { name, bio, dailyStudyGoal } = body as Record<string, unknown>;
    const goalAllowed = dailyStudyGoal === undefined ||
      (session.role === 'STUDENT' && typeof dailyStudyGoal === 'number' &&
        Number.isInteger(dailyStudyGoal) && dailyStudyGoal >= 1 && dailyStudyGoal <= 20);
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 ||
        typeof bio !== 'string' || bio.trim().length > 300 || !goalAllowed) {
      return NextResponse.json({ error: 'Проверьте имя, описание и дневную цель (от 1 до 20 шагов).' }, { status: 400 });
    }
    const user = await db.user.update({
      where: { id: session.userId },
      data: {
        name: name.trim(),
        bio: bio.trim() || null,
        dailyStudyGoal: typeof dailyStudyGoal === 'number' ? dailyStudyGoal : undefined,
      },
      select: { name: true, bio: true, dailyStudyGoal: true },
    });
    return NextResponse.json({ user });
  } catch (error) {
    if (error instanceof RequestBodyTooLarge || error instanceof SyntaxError || error instanceof TypeError) {
      return NextResponse.json({ error: 'Не удалось прочитать данные профиля.' }, { status: 400 });
    }
    console.error('Profile update failed');
    return NextResponse.json({ error: 'Не удалось сохранить профиль.' }, { status: 500 });
  }
}
