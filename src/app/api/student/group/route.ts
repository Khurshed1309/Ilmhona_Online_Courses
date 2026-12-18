import { NextResponse } from 'next/server';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function POST(req: Request) {
  try {
    const session = await getCurrentUser();
    if (!session || session.role !== 'STUDENT') {
      return NextResponse.json({ error: 'Войдите как ученик.' }, { status: 401 });
    }
    // Bound the body before parsing it, including when Content-Length is absent.
    const body = await readJson(req, 4096).catch(error => error);
    if (body instanceof RequestBodyTooLarge) {
      return NextResponse.json({ error: 'Превышен размер запроса.' }, { status: 413 });
    }
    const payload = body && typeof body === 'object' && !Array.isArray(body) ? body as Record<string, unknown> : null;
    const code = typeof payload?.code === 'string' ? payload.code.trim().toUpperCase() : '';
    if (!code || code.length > 80) {
      return NextResponse.json({ error: 'Введите действительный код группы.' }, { status: 400 });
    }
    return await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214053)::text`;
      if (await tx.platformOwner.findUnique({ where: { id: 'owner' }, select: { id: true } })) {
        return NextResponse.json({ error: 'Ученики добавляются в группу автоматически.' }, { status: 410 });
      }
      const group = await tx.group.findUnique({
        where: { code, archivedAt: null }, select: { id: true, code: true, name: true },
      });
      if (!group) return NextResponse.json({ error: 'Группа с таким кодом не найдена.' }, { status: 404 });
      const existing = await tx.user.findUnique({
        where: { id: session.userId }, select: { groupId: true, role: true },
      });
      if (!existing || existing.role !== 'STUDENT') return NextResponse.json({ error: 'Ученик не найден.' }, { status: 403 });
      if (existing.groupId && existing.groupId !== group.id) {
        return NextResponse.json({ error: 'Вы уже состоите в другой группе. Обратитесь к преподавателю.' }, { status: 409 });
      }
      if (!existing.groupId) {
        const update = await tx.user.updateMany({
          where: { id: session.userId, role: 'STUDENT', isBlocked: false, groupId: null },
          data: { groupId: group.id, groupCode: group.code },
        });
        if (!update.count) return NextResponse.json({ error: 'Состав группы изменился. Обновите страницу.' }, { status: 409 });
      }
      return NextResponse.json({ success: true, group });
    });
  } catch (error) {
    console.error('student/group failed', error);
    return NextResponse.json({ error: 'Не удалось вступить в группу.' }, { status: 500 });
  }
}
