import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { isTimedExam } from '@/lib/exam';
import { examModuleSelect, startExam } from '@/lib/exam-store';
import { publishedCourseWhere } from '@/lib/published-study';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Войдите, чтобы начать итоговую работу.' }, { status: 401 });
    if (user.role !== 'STUDENT') return NextResponse.json({ error: 'Попытки доступны ученикам.' }, { status: 403 });

    const { id } = await params;
    const module = await db.module.findFirst({
      where: { id, course: publishedCourseWhere, lessons: { some: { orderIndex: { gte: 0 } } } },
      select: examModuleSelect,
    });
    if (!module || !isTimedExam(module)) {
      return NextResponse.json({ error: 'Итоговая работа не найдена.' }, { status: 404 });
    }
    const exam = await startExam(module, user);
    return NextResponse.json({ exam });
  } catch {
    console.error('Exam attempt start failed');
    return NextResponse.json({ error: 'Не удалось открыть попытку. Попробуйте ещё раз.' }, { status: 500 });
  }
}
