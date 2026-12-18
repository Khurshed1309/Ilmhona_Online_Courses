import { NextResponse } from 'next/server';
import { readJson, RequestBodyTooLarge } from '@/lib/request-json';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { submissionsOf } from '@/lib/teacher-scope';
import { lockRewardTask, rewardTaskKey, rewardWhere, rewardReviewInfo, isRewardRevoked, revocationFeedback } from '@/lib/reward-moderation';
import { refreshLessonProgressInTransaction } from '@/lib/lesson-progress-store';
import type { Prisma } from '@prisma/client';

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
          select: { id: true, name: true, login: true, avatar: true },
        },
        assignment: true,
        step: true,
      },
    });

    if (!submission) {
      return NextResponse.json({ error: 'Отправка не найдена' }, { status: 404 });
    }

    const taskKey = rewardTaskKey(submission.stepId, submission.assignmentId, submission.assignment?.stepId);
    const reward = taskKey ? await db.studentReward.findUnique({ where: rewardWhere(submission.studentId, taskKey) }) : null;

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
      reward: rewardReviewInfo(reward, user.userId),
    });
  } catch (error) {
    console.error('teacher/review failed', error);
    return NextResponse.json({ error: 'Не удалось обработать проверку' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    // Limit memory spent parsing review comments, independent of field validation.
    const input = await readJson(req, 48 * 1024).catch(error => error);
    if (input instanceof RequestBodyTooLarge) {
      return NextResponse.json({ error: 'Превышен размер запроса.' }, { status: 413 });
    }
    const { submissionId, grade, feedback = '', status, action = 'review' } =
      input && typeof input === 'object' && !Array.isArray(input) ? input as Record<string, unknown> : {};
    if (typeof submissionId !== 'string' || !submissionId
      || typeof grade !== 'number' || !Number.isInteger(grade) || grade < 0 || grade > 100
      || typeof feedback !== 'string' || feedback.length > 8000
      || typeof action !== 'string' || !['review', 'revoke', 'restore'].includes(action)
      || (status !== undefined && status !== 'ACCEPTED' && status !== 'NEEDS_REVISION')) {
      return NextResponse.json({ error: 'Укажите отправку, действие и целую оценку от 0 до 100' }, { status: 400 });
    }
    if (action === 'revoke' && !feedback.trim()) {
      return NextResponse.json({ error: 'Укажите причину аннулирования.' }, { status: 400 });
    }

    const result = await db.$transaction(async tx => {
      const target = await tx.submission.findFirst({
        where: { ...submissionsOf(user.userId), id: submissionId },
        include: { step: true, assignment: { include: { step: true } } },
      });
      if (!target) return { error: 'Отправка не найдена', http: 404 } as const;
      const stepId = target.stepId || target.assignment?.stepId;
      const step = target.step || target.assignment?.step;
      const taskKey = rewardTaskKey(target.stepId, target.assignmentId, target.assignment?.stepId);
      if (!taskKey) return { error: 'Задача не найдена', http: 404 } as const;
      await lockRewardTask(tx, target.studentId, taskKey);
      const key = rewardWhere(target.studentId, taskKey);
      const reward = await tx.studentReward.findUnique({ where: key });
      const locked = isRewardRevoked(reward);
      const now = new Date();
      const reviewer = { reviewedById: user.userId, reviewedAt: now };
      const progressKey = stepId ? { studentId_stepId: { studentId: target.studentId, stepId } } : null;
      const sameTask: Prisma.SubmissionWhereInput = stepId
        ? { OR: [{ stepId }, { assignment: { stepId } }] }
        : { assignmentId: target.assignmentId };
      let reviewStatus = status ?? (grade >= 60 ? 'ACCEPTED' : 'NEEDS_REVISION');
      let reviewGrade = grade;
      let reviewFeedback = feedback;
      let reviewScore: number | undefined;

      if (action === 'revoke') {
        if (locked || !reward || reward.points <= 0) return { error: 'Нет действующих рейтинговых баллов для аннулирования.', http: 409 } as const;
        const prior = progressKey ? await tx.stepProgress.findUnique({ where: progressKey }) : null;
        await tx.studentReward.update({
          where: key, data: {
            points: 0, revokedPoints: reward.points, revokedById: user.userId,
            revokedAt: now, revocationReason: feedback.trim(), restoredAt: null,
            revokedStepScore: prior?.isCompleted ? prior.score : null,
            revokedStepCompletedAt: prior?.isCompleted ? prior.completedAt : null,
            revokedStepFullyCorrect: prior?.isCompleted ? prior.fullyCorrect : null,
          },
        });
        reviewStatus = 'NEEDS_REVISION'; reviewGrade = 0; reviewScore = 0;
        reviewFeedback = revocationFeedback(feedback.trim());
        // Reapply teacher scope: historical homework may belong to a previous group.
        await tx.submission.updateMany({
          where: { studentId: target.studentId, AND: [submissionsOf(user.userId), sameTask, { OR: [{ status: 'ACCEPTED' }, { teacherGrade: { gte: 60 } }] }] },
          data: { status: reviewStatus, teacherGrade: 0, score: 0, teacherFeedback: reviewFeedback, ...reviewer },
        });
        if (stepId) {
          await tx.stepProgress.updateMany({
            where: { studentId: target.studentId, stepId },
            data: { isCompleted: false, score: 0, fullyCorrect: false, completedAt: null },
          });
          if (step) await refreshLessonProgressInTransaction(tx, target.studentId, step.lessonId, true);
        }
      } else if (action === 'restore') {
        if (!locked || !reward || reward.revokedById !== user.userId || !reward.revokedPoints) {
          return { error: 'Восстановить баллы может только преподаватель, который их аннулировал.', http: 403 } as const;
        }
        await tx.studentReward.update({ where: key, data: { points: reward.revokedPoints, restoredAt: now } });
        reviewStatus = 'ACCEPTED'; reviewGrade = 100;
        reviewScore = target.assignment?.maxScore ?? target.step?.maxScore ?? 0;
        reviewFeedback = 'Зачёт и рейтинговые баллы восстановлены преподавателем.' +
          (feedback.trim() && feedback !== target.teacherFeedback ? ' ' + feedback.trim() : '');
        if (stepId && step && progressKey && (reward.revokedStepScore !== null || target.stepId)) {
          const data = {
            isCompleted: true, score: reward.revokedStepScore ?? step.maxScore,
            fullyCorrect: reward.revokedStepFullyCorrect,
            completedAt: reward.revokedStepCompletedAt ?? now,
          };
          await tx.stepProgress.upsert({
            where: progressKey, update: data,
            create: { studentId: target.studentId, stepId, lastCode: target.code, ...data },
          });
          await refreshLessonProgressInTransaction(tx, target.studentId, step.lessonId);
        }
      } else if (locked) {
        return { error: 'Зачёт аннулирован. Используйте отдельное действие «Восстановить баллы».', http: 409 } as const;
      }
      const submission = await tx.submission.update({
        where: { ...submissionsOf(user.userId), id: submissionId },
        data: { teacherGrade: reviewGrade, teacherFeedback: reviewFeedback, status: reviewStatus, score: reviewScore, ...reviewer },
        select: { teacherGrade: true, teacherFeedback: true, status: true, score: true },
      });
      const updatedReward = await tx.studentReward.findUnique({ where: key });
      return { success: true, submission, reward: rewardReviewInfo(updatedReward, user.userId) } as const;
    }, { timeout: 15000 });
    if ('error' in result) return NextResponse.json({ error: result.error }, { status: result.http });
    return NextResponse.json(result);
  } catch (error) {
    console.error('teacher/review failed', error);
    return NextResponse.json({ error: 'Не удалось обработать проверку' }, { status: 500 });
  }
}
