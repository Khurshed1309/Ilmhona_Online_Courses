import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken, AUTH_COOKIE_NAME, sessionsConfigured } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    if (!sessionsConfigured()) {
      return NextResponse.json({ error: 'Регистрация временно недоступна' }, { status: 503 });
    }
    const { name, email, password, role = 'STUDENT', inviteCode } = (await req.json().catch(() => null)) ?? {};
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100
      || typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72
      || (role !== 'STUDENT' && role !== 'TEACHER')
      || (inviteCode !== undefined && (typeof inviteCode !== 'string' || inviteCode.length > 80))) {
      return NextResponse.json({ error: 'Укажите имя, действительный email и пароль (от 8 символов, до 72 байт)' }, { status: 400 });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const invite = role === 'STUDENT' && inviteCode?.trim() ? inviteCode.trim().toUpperCase() : null;
    const group = invite ? await db.group.findUnique({
      where: { code: invite },
      select: { id: true, code: true },
    }) : null;
    if (invite && !group) {
      return NextResponse.json({ error: 'Код группы не найден. Проверьте его или оставьте поле пустым' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.$transaction(async (tx) => {
      const registered = await tx.user.create({
        data: {
          name: name.trim(),
          email: normalizedEmail,
          passwordHash,
          role,
          groupId: group?.id ?? null,
          groupCode: group?.code ?? null,
        },
        include: { group: true },
      });
      if (role === 'TEACHER') {
        await tx.group.create({
          data: {
            name: `Группа ${registered.name}`,
            code: 'GRP-' + randomBytes(8).toString('hex').toUpperCase(),
            teacherId: registered.id,
          },
        });
      }
      return registered;
    });

    const token = signToken({ userId: user.id, email: user.email, name: user.name, role, groupId: user.groupId, sessionVersion: user.sessionVersion });
    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id, email: user.email, name: user.name, role,
        group: user.group ? { id: user.group.id, name: user.group.name, code: user.group.code } : null,
      },
    });
    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60,
    });
    return response;
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
      return NextResponse.json({ error: 'Не удалось зарегистрировать аккаунт с этим адресом' }, { status: 409 });
    }
    console.error('Registration failed', error);
    return NextResponse.json({ error: 'Не удалось зарегистрироваться' }, { status: 500 });
  }
}
