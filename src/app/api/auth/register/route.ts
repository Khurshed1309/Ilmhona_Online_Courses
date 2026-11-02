import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { signToken, AUTH_COOKIE_NAME } from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const { name, email, password, role = 'STUDENT', inviteCode } = await req.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: 'Заполните все обязательные поля' },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existing = await db.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: 'Пользователь с таким email уже зарегистрирован' },
        { status: 400 }
      );
    }

    let targetGroupId: string | null = null;
    let validGroupCode: string | null = null;

    if (inviteCode && inviteCode.trim()) {
      const group = await db.group.findUnique({
        where: { code: inviteCode.trim().toUpperCase() },
      });
      if (group) {
        targetGroupId = group.id;
        validGroupCode = group.code;
      }
    }

    // Default to the first group if no code was specified for student
    if (!targetGroupId && role === 'STUDENT') {
      const defaultGroup = await db.group.findFirst();
      if (defaultGroup) {
        targetGroupId = defaultGroup.id;
        validGroupCode = defaultGroup.code;
      }
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await db.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: role === 'TEACHER' ? 'TEACHER' : 'STUDENT',
        groupId: targetGroupId,
        groupCode: validGroupCode,
      },
      include: { group: true },
    });

    // If teacher registered, create a default group for them
    if (user.role === 'TEACHER') {
      const generatedCode = 'CPP' + Math.floor(1000 + Math.random() * 9000);
      await db.group.create({
        data: {
          name: `Группа ${user.name}`,
          code: generatedCode,
          teacherId: user.id,
        },
      });
    }

    const token = signToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role as any,
      groupId: user.groupId,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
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
  } catch (error: any) {
    return NextResponse.json(
      { error: `Ошибка при регистрации: ${error.message}` },
      { status: 500 }
    );
  }
}

