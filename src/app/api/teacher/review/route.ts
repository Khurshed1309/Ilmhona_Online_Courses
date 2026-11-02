import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';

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

    const submission = await db.submission.findUnique({
      where: { id: submissionId },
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
        OR: [
          { assignmentId: submission.assignmentId || undefined },
          { stepId: submission.stepId || undefined },
        ],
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
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const { submissionId, grade, feedback, status } = await req.json();

    if (!submissionId) {
      return NextResponse.json({ error: 'submissionId не передан' }, { status: 400 });
    }

    const updated = await db.submission.update({
      where: { id: submissionId },
      data: {
        teacherGrade: grade !== undefined ? Number(grade) : undefined,
        teacherFeedback: feedback || '',
        status: status || (grade >= 60 ? 'ACCEPTED' : 'NEEDS_REVISION'),
        reviewedById: user.userId,
        reviewedAt: new Date(),
      },
      include: {
        student: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ success: true, submission: updated });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

