import { demoEmailAllowed } from '@/lib/auth-demo';
import { NextResponse } from 'next/server';
import { readSession } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const session = await readSession();
    if (!session) {
      return NextResponse.json({ user: null });
    }

    const user = await db.user.findUnique({
      where: session,
      select: {
        id: true,
        email: true,
        name: true,
        emailVerifiedAt: true,
        googleSubject: true,
        profilePending: true,
        role: true,
        avatar: true,
        bio: true,
        groupCode: true,
        groupId: true,
        group: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
      },
    });

    if (!user || !demoEmailAllowed(user.email)) return NextResponse.json({ user: null });
    const { googleSubject, ...profile } = user;
    return NextResponse.json({ user: { ...profile, googleLinked: Boolean(googleSubject) } });
  } catch {
    return NextResponse.json(
      { error: "Не удалось загрузить профиль." },
      { status: 500 }
    );
  }
}

