import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken, AUTH_COOKIE_NAME, isUserRole, permittedAccount, sessionsConfigured } from '@/lib/auth';
import { normalizeLogin } from '@/lib/account-login.cjs';
import { admitLogin, clearLoginAttempts } from '@/lib/login-attempts';

const INVALID_LOGIN = 'Неверный логин или пароль';
export async function POST(req: Request) {
  try {
    if (!sessionsConfigured()) return NextResponse.json({ error: 'Вход временно недоступен' }, { status: 503 });
    const { login, email, password } = (await req.json().catch(() => null)) ?? {};
    // Old email is accepted only as an alias for an existing legacy account.
    const identifier = login ?? email;
    if (typeof identifier !== 'string' || !identifier.trim() || identifier.length > 254 ||
        typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) {
      return NextResponse.json({ error: 'Укажите логин и пароль' }, { status: 400 });
    }
    const value = identifier.trim().toLowerCase();
    const normalized = normalizeLogin(value);
    const user = normalized ? await db.user.findUnique({ where: { login: normalized } })
      : value.includes('@') ? await db.user.findUnique({ where: { email: value } }) : null;
    if (!user || !isUserRole(user.role) || !(await permittedAccount(user))) {
      return NextResponse.json({ error: INVALID_LOGIN }, { status: 401 });
    }
    if (!(await admitLogin(user.id))) {
      return NextResponse.json({ error: 'Слишком много попыток. Попробуйте через 10 минут.' }, { status: 429 });
    }
    if (!(await bcrypt.compare(password, user.passwordHash))) return NextResponse.json({ error: INVALID_LOGIN }, { status: 401 });
    await clearLoginAttempts(user.id);
    const token = signToken({ userId: user.id, email: user.email, login: user.login, name: user.name, role: user.role, groupId: user.groupId, sessionVersion: user.sessionVersion });
    const response = NextResponse.json({ success: true, user: { id: user.id, login: user.login, name: user.name, role: user.role, avatar: user.avatar } });
    response.cookies.set(AUTH_COOKIE_NAME, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 24 * 60 * 60 });
    return response;
  } catch {
    console.error('Login failed');
    return NextResponse.json({ error: 'Не удалось войти' }, { status: 500 });
  }
}
