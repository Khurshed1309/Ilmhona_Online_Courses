import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { submissionsOf } from '@/lib/teacher-scope';

export async function GET(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const submissionId = searchParams.get('id');

    if (!submissionId) {
      return NextResponse.json({ error: 'ID отправки не указан' }, { status: 400 });
    }

    const scope = submissionsOf(user.userId);
    const submission = await db.submission.findFirst({
      where: { id: submissionId, ...scope },
      include: {
        student: {
          select: { id: true, name: true, email: true, avatar: true },
        },
        assignment: true,
        step: true,
      },
    });

    if (!submission) {
      return NextResponse.json({ error: 'Отправка не найдена' }, { status: 404 });
    }

    // Also get all previous attempts of this student for context
    const previousAttempts = await db.submission.findMany({
      where: {
        studentId: submission.studentId,
        ...scope,
        ...(submission.assignmentId
          ? { assignmentId: submission.assignmentId }
          : submission.stepId ? { assignmentId: null, stepId: submission.stepId } : { id: submission.id }),
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        status: true,
        score: true,
        createdAt: true,
        executionTimeMs: true,
      },
    });

    let parsedTestResults = [];
    if (submission.testResults) {
      try {
        parsedTestResults = JSON.parse(submission.testResults);
      } catch {
        parsedTestResults = [];
      }
    }

    return NextResponse.json({
      submission: {
        ...submission,
        testResults: parsedTestResults,
      },
      previousAttempts,
    });
  } catch (error) {
    console.error('teacher/review failed', error);
    return NextResponse.json({ error: 'Не удалось обработать проверку' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const { submissionId, grade, feedback = '', status } = (await req.json().catch(() => null)) ?? {};
    if (typeof submissionId !== 'string' || !submissionId
      || typeof grade !== 'number' || !Number.isInteger(grade) || grade < 0 || grade > 100
      || typeof feedback !== 'string' || feedback.length > 8000
      || (status !== undefined && status !== 'ACCEPTED' && status !== 'NEEDS_REVISION')) {
      return NextResponse.json({ error: 'Укажите отправку и целую оценку от 0 до 100' }, { status: 400 });
    }

    const updated = await db.submission.updateMany({
      where: { id: submissionId, ...submissionsOf(user.userId) },
      data: {
        teacherGrade: grade,
        teacherFeedback: feedback,
        status: status ?? (grade >= 60 ? 'ACCEPTED' : 'NEEDS_REVISION'),
        reviewedById: user.userId,
        reviewedAt: new Date(),
      },
    });

    if (!updated.count) return NextResponse.json({ error: 'Отправка не найдена' }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('teacher/review failed', error);
    return NextResponse.json({ error: 'Не удалось обработать проверку' }, { status: 500 });
  }
}

