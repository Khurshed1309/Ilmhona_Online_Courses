import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ user: null });
    }

    const user = await db.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        login: true,
        name: true,
        role: true,
        avatar: true,
        bio: true,
        dailyStudyGoal: true,
        groupId: true,
        group: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    return NextResponse.json({ user });
  } catch {
    return NextResponse.json(
      { error: 'Не удалось проверить сеанс.' },
      { status: 500 }
    );
  }
}

