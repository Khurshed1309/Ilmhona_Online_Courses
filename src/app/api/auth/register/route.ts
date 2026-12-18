import { NextResponse } from 'next/server';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import bcrypt from 'bcryptjs';
import { checkAuthLimit } from '@/lib/auth-limit';
import { db } from '@/lib/db';
import { signToken, AUTH_COOKIE_NAME, sessionsConfigured } from '@/lib/auth';
import { normalizeLogin, validPassword } from '@/lib/account-login.cjs';
import { oldestGroupFirst } from '@/lib/teacher-scope';

export async function POST(req: Request) {
  try {
    // An employer deployment can provision its own students without public sign-up.
    if (process.env.ILMHONA_REGISTRATION_MODE === 'closed') {
      return NextResponse.json({ error: 'Регистрация закрыта. Обратитесь к преподавателю.' }, { status: 403 });
    }
    if (!sessionsConfigured()) return NextResponse.json({ error: 'Регистрация временно недоступна' }, { status: 503 });
    let payload: unknown;
    try {
      payload = await readJson(req, 4096);
    } catch (error) {
      const status = error instanceof RequestBodyTooLarge ? 413 : 400;
      return NextResponse.json({ error: 'Не удалось прочитать запрос.' }, { status });
    }
    const body = payload && typeof payload === 'object' && !Array.isArray(payload)
      ? payload as Record<string, unknown> : {};
    const { name, login: rawLogin, password, role, inviteCode } = body;
    if (role !== undefined && role !== 'STUDENT') return NextResponse.json({ error: 'Доступ преподавателя не выдаётся при регистрации.' }, { status: 403 });
    if (inviteCode) return NextResponse.json({ error: 'Код группы больше не нужен. Обновите страницу регистрации.' }, { status: 400 });
    const login = normalizeLogin(rawLogin);
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100 || !login || typeof password !== 'string' || !validPassword(password)) {
      return NextResponse.json({ error: 'Укажите имя, логин (3–32 символа: латинские буквы, цифры, точка, дефис, подчёркивание) и пароль от 8 символов, до 72 байт.' }, { status: 400 });
    }
    const limited = await checkAuthLimit('register', login, req.headers);
    if (limited) return limited;
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await db.$transaction(async tx => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214053)::text`;
      const owner = await tx.platformOwner.findUnique({ where: { id: 'owner' }, select: { userId: true } });
      const group = owner ? await tx.group.findFirst({ where: { teacherId: owner.userId, archivedAt: null }, orderBy: oldestGroupFirst, select: { id: true } }) : null;
      if (owner && !group) throw new Error('The configured owner needs a group');
      return tx.user.create({ data: { name: name.trim(), login, passwordHash, role: 'STUDENT', groupId: group?.id ?? null } });
    });
    const token = signToken(user.id, user.sessionVersion);
    const response = NextResponse.json({ success: true, user: { id: user.id, login: user.login, name: user.name, role: 'STUDENT' } });
    response.cookies.set(AUTH_COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 24 * 60 * 60 });
    return response;
  } catch (error) {
    if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') return NextResponse.json({ error: 'Такой логин уже занят' }, { status: 409 });
    console.error('Registration failed');
    return NextResponse.json({ error: 'Не удалось зарегистрироваться' }, { status: 500 });
  }
}
