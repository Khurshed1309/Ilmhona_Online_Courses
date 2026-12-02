import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { reserveLoginAttempt } from '@/lib/login-attempts';
import { db } from '@/lib/db';
import { signToken, AUTH_COOKIE_NAME, isUserRole, sessionsConfigured } from '@/lib/auth';

const INVALID_LOGIN = 'Неверный email или пароль';
// Maintain bcrypt's work for unknown accounts so their response timing is similar.
const DUMMY_PASSWORD_HASH = '$2a$10$7YFHsMVheWkBN90CoS6jZ.jJh3NWPhJba0v.jwdBn957CQP7u4jgK';
const LEGACY_FIXTURE_PASSWORDS = new Map([
  ['teacher@cpp-edu.ru', 'teacher123'],
  ['dmitry@cpp-edu.ru', 'student123'],
  ['elena@cpp-edu.ru', 'student123'],
  ['maxim@cpp-edu.ru', 'student123'],
  ['anna@cpp-edu.ru', 'student123'],
]);

export async function POST(req: Request) {
  try {
    if (!sessionsConfigured()) {
      return NextResponse.json({ error: 'Вход временно недоступен' }, { status: 503 });
    }
    const { email, password } = (await req.json().catch(() => null)) ?? {};

    if (typeof email !== 'string' || !email.trim() || email.length > 254
      || typeof password !== 'string' || !password || password.length > 256) {
      return NextResponse.json(
        { error: 'Укажите email и пароль' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();
    let retryAfter: number;
    try {
      retryAfter = await reserveLoginAttempt(normalizedEmail);
    } catch {
      console.error('Login attempt limiter unavailable');
      return NextResponse.json({ error: 'Вход временно недоступен. Попробуйте позже' }, { status: 503 });
    }
    if (retryAfter > 0) {
      return NextResponse.json(
        { error: 'Слишком много попыток входа. Повторите позже' },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }

    const user = await db.user.findUnique({
      where: { email: normalizedEmail },
      include: { group: true },
    });

    const isMatch = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_PASSWORD_HASH);
    if (!user || !isUserRole(user.role) || !isMatch) {
      return NextResponse.json({ error: INVALID_LOGIN }, { status: 401 });
    }

    const legacyPassword = LEGACY_FIXTURE_PASSWORDS.get(normalizedEmail);
    if (process.env.NODE_ENV === 'production' && legacyPassword
      && await bcrypt.compare(legacyPassword, user.passwordHash)) {
      return NextResponse.json({ error: INVALID_LOGIN }, { status: 401 });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      groupId: user.groupId,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        group: user.group ? { id: user.group.id, name: user.group.name, code: user.group.code } : null,
      },
    });

    // Set HTTP-only cookie
    response.cookies.set(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    return response;
  } catch {
    console.error('Login failed');
    return NextResponse.json(
      { error: 'Не удалось войти' },
      { status: 500 }
    );
  }
}
