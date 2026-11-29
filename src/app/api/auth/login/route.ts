import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken, AUTH_COOKIE_NAME, isUserRole, sessionsConfigured } from '@/lib/auth';

const INVALID_LOGIN = 'Неверный email или пароль';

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

    const user = await db.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { group: true },
    });

    if (!user || !isUserRole(user.role)) {
      return NextResponse.json(
        { error: INVALID_LOGIN },
        { status: 401 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: INVALID_LOGIN },
        { status: 401 }
      );
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      groupId: user.groupId,
      sessionVersion: user.sessionVersion,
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
  } catch (error) {
    console.error('Login failed', error);
    return NextResponse.json(
      { error: 'Не удалось войти' },
      { status: 500 }
    );
  }
}

