import { NextResponse } from 'next/server';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import bcrypt from 'bcryptjs';
import { isPublishedDemoPassword } from '@/lib/auth-limit';
import { db } from '@/lib/db';
import { AUTH_COOKIE_NAME, getCurrentUser, isUserRole, permittedAccount, signToken } from '@/lib/auth';
import { validPassword } from '@/lib/account-login.cjs';
import { admitLogin } from '@/lib/login-attempts';

export async function POST(req: Request) {
  const session = await getCurrentUser();
  if (!session) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 });
  let payload: unknown;
  try {
    payload = await readJson(req, 4096);
  } catch (error) {
    const status = error instanceof RequestBodyTooLarge ? 413 : 400;
    return NextResponse.json({ error: 'Не удалось прочитать запрос.' }, { status });
  }
  const body = payload && typeof payload === 'object' && !Array.isArray(payload)
    ? payload as Record<string, unknown> : {};
  const { currentPassword, newPassword } = body;
  if (typeof currentPassword !== 'string' || !currentPassword || Buffer.byteLength(currentPassword) > 72 || typeof newPassword !== 'string' || !validPassword(newPassword, session.role === 'TEACHER' ? 12 : 8) || currentPassword === newPassword) {
    return NextResponse.json({ error: 'Укажите текущий и новый пароль (для ученика от 8 символов, для преподавателя от 12, до 72 байт). Они должны различаться.' }, { status: 400 });
  }
  try {
    const user = await db.user.findUnique({ where: { id: session.userId, sessionVersion: session.sessionVersion } });
    if (!user || !isUserRole(user.role) || !(await permittedAccount(user))) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 });
    if (user.email && isPublishedDemoPassword(user.email, newPassword)) {
      return NextResponse.json({ error: 'Выберите другой пароль.' }, { status: 400 });
    }
    if (!(await admitLogin(user.id))) return NextResponse.json({ error: 'Слишком много попыток. Попробуйте через 10 минут.' }, { status: 429 });
    if (!(await bcrypt.compare(currentPassword, user.passwordHash))) return NextResponse.json({ error: 'Текущий пароль неверен.' }, { status: 400 });
    const passwordHash = await bcrypt.hash(newPassword, 10);
    const updated = await db.$transaction(async tx => {
      const changed = await tx.user.updateMany({ where: { id: user.id, isBlocked: false, sessionVersion: user.sessionVersion, passwordHash: user.passwordHash },
        data: { passwordHash, sessionVersion: { increment: 1 } } });
      if (changed.count) await tx.authAttempt.deleteMany({ where: { userId: user.id } });
      return changed.count;
    });
    if (!updated) return NextResponse.json({ error: 'Аккаунт изменился. Войдите снова.' }, { status: 409 });
    const token = signToken(user.id, user.sessionVersion + 1);
    const response = NextResponse.json({ success: true });
    response.cookies.set(AUTH_COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 24 * 60 * 60 });
    return response;
  } catch {
    return NextResponse.json({ error: 'Не удалось изменить пароль.' }, { status: 500 });
  }
}
