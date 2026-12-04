import { publishedCourseWhere } from '@/lib/published-study';
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { examModuleSelect, examWriteBlock } from '@/lib/exam-store';
import { PRACTICE_PYTHON_COURSE, PYTHON_COURSE } from '@/lib/courses';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ stepId: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Войдите в аккаунт.' }, { status: 401 });
  const { stepId } = await params;
  const accepted = await db.stepProgress.findFirst({
    where: {
      studentId: user.userId,
      stepId,
      isCompleted: true,
      step: {
        orderIndex: { gte: 0 },
        stepType: 'CODE_PRACTICE',
        lesson: { module: { course: { slug: { in: [PYTHON_COURSE, PRACTICE_PYTHON_COURSE, 'python-ilmhona-archive'] }, ...publishedCourseWhere } } },
      },
    },
    select: { step: { select: { solutionCode: true, lesson: { select: { module: { select: examModuleSelect } } } } } },
  });
  if (!accepted?.step.solutionCode) {
    return NextResponse.json({ error: 'Эталонное решение доступно после успешной проверки задачи.' }, { status: 403 });
  }
  const blocked = await examWriteBlock(accepted.step.lesson.module, user);
  if (blocked) return blocked;
  return NextResponse.json(
    { code: accepted.step.solutionCode },
    { headers: { 'Cache-Control': 'private, no-store' } },
  );
}
