import { publishedCourseWhere } from '@/lib/published-study';
import { combineStudyCounts } from '@/lib/study-metrics';
import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getCurrentUser } from '@/lib/auth';
import { db } from '@/lib/db';
import { activeLessonStep, countsTowardLesson, measureStudy, summarizeLessonProgress } from '@/lib/lesson-steps';
import { studentsOf } from '@/lib/teacher-scope';
import { startedCourseIds } from '@/lib/started-courses';

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || user.role !== 'TEACHER') {
      return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    }

    const { id: studentId } = await params;

    const student = await db.user.findFirst({
      where: { id: studentId, ...studentsOf(user.userId) },
      select: {
        id: true,
        name: true,
        login: true,
        isBlocked: true,
        avatar: true,
        bio: true,
        createdAt: true,
        group: {
          select: { id: true, name: true },
        },
      },
    });

    if (!student) {
      return NextResponse.json({ error: 'Студент не найден' }, { status: 404 });
    }

    // Keep all topics of started courses, but never unrelated curricula.
    const courseIds = await startedCourseIds(studentId);
    const modules = await db.module.findMany({
      where: { courseId: { in: courseIds }, course: publishedCourseWhere },
      orderBy: [{ course: { title: 'asc' } }, { orderIndex: 'asc' }],
      include: {
        course: { select: { title: true } },
        lessons: {
            where: { orderIndex: { gte: 0 } },
          orderBy: { orderIndex: 'asc' },
          include: {
            steps: {
              where: activeLessonStep,
              orderBy: { orderIndex: 'asc' },
            },
          },
        },
      },
    });

    // Fetch student's step progress
    const stepProgresses = await db.stepProgress.findMany({
      where: { studentId },
    });
    const stepProgressMap = new Map(stepProgresses.map((sp) => [sp.stepId, sp]));

    // Fetch student's submissions with code
    const submissions = await db.submission.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        stepId: true,
        code: true,
        status: true,
        score: true,
        executionTimeMs: true,
        createdAt: true,
      },
    });

    // Submissions map by stepId (latest first)
    const submissionsByStep = new Map<string, any[]>();
    submissions.forEach((sub) => {
      if (sub.stepId) {
        const list = submissionsByStep.get(sub.stepId) || [];
        list.push(sub);
        submissionsByStep.set(sub.stepId, list);
      }
    });

    // Fetch student's lesson progress
    const lessonProgresses = await db.lessonProgress.findMany({
      where: { studentId },
    });
    const lessonProgressMap = new Map(lessonProgresses.map((lp) => [lp.lessonId, lp]));

    let totalLessonsCount = 0;
    let completedLessonsCount = 0;
    let totalSolvedTasksCount = 0;
    let totalStepsDone = 0;

    const detailedModules = modules.map((mod) => {
      const lessons = mod.lessons.map((les) => {
        const available = les.steps.filter(countsTowardLesson);
        const availableIds = new Set(available.map(step => step.id));
        const progress = summarizeLessonProgress(available, id => stepProgressMap.get(id)?.isCompleted ?? false,
          lessonProgressMap.get(les.id)?.isCompleted);
        if (progress.totalSteps > 0) totalLessonsCount++;
        if (progress.isCompleted) completedLessonsCount++;
        totalStepsDone += progress.completedSteps;
        let firstIncompleteStepTitle: string | null = null;
        let firstIncompleteStepOrder: number | null = null;

        const stepsWithStatus = les.steps.map((st) => {
          const prog = stepProgressMap.get(st.id);
          const subs = submissionsByStep.get(st.id) || [];
          const isDone = !!prog?.isCompleted;

          const progressEligible = availableIds.has(st.id);
          if (progressEligible && isDone && st.stepType === 'CODE_PRACTICE') totalSolvedTasksCount++;
          if (progressEligible && !isDone && !firstIncompleteStepTitle) {
            firstIncompleteStepTitle = st.title;
            firstIncompleteStepOrder = st.orderIndex;
          }

          return {
            id: st.id,
            orderIndex: st.orderIndex,
            stepType: st.stepType,
            title: st.title,
            maxScore: st.maxScore,
            isCompleted: isDone,
            progressEligible,
            score: prog?.score || 0,
            completedAt: prog?.completedAt || null,
            lastCode: prog?.lastCode || subs[0]?.code || null,
            latestSubmission: subs[0] || null,
            totalSubmissionsCount: subs.length,
          };
        });


        return {
          id: les.id,
          orderIndex: les.orderIndex,
          title: les.title,
          description: les.description,
          ...progress,
          study: measureStudy(les.steps, id => !!stepProgressMap.get(id)?.isCompleted, id => stepProgressMap.get(id)?.score ?? 0),
          stoppedAtStep: progress.isCompleted || progress.status === 'UNAVAILABLE' ? null : firstIncompleteStepTitle || 'Не начат',
          stoppedAtOrder: firstIncompleteStepOrder,
          steps: stepsWithStatus,
        };
      });

      return {
        id: mod.id,
        weekNumber: mod.weekNumber,
        courseTitle: mod.course.title,
        title: mod.title,
        description: mod.description,
        lessons,
      };
    });

    const overallPercent = totalLessonsCount > 0 ? Math.round((completedLessonsCount / totalLessonsCount) * 100) : 0;

    return NextResponse.json({
      student: {
        ...student,
        overallPercent,
        study: combineStudyCounts(detailedModules.flatMap(module => module.lessons.map(lesson => lesson.study))),
        completedLessonsCount,
        totalLessonsCount,
        totalSolvedTasksCount,
        totalStepsDone,
      },
      modules: detailedModules,
    });
  } catch (error) {
    console.error('teacher/students/[id] failed', error);
    return NextResponse.json({ error: 'Не удалось загрузить данные студента' }, { status: 500 });
  }
}


export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const owner = await getCurrentUser();
    if (!owner || owner.role !== 'TEACHER') return NextResponse.json({ error: 'Доступ запрещен' }, { status: 403 });
    const { id } = await params;
    const { action } = (await req.json().catch(() => null)) ?? {};
    if (!['block', 'unblock', 'reset-password'].includes(action)) return NextResponse.json({ error: 'Неизвестное действие' }, { status: 400 });
    const where = { id, ...studentsOf(owner.userId) };
    if (!(await db.user.findFirst({ where, select: { id: true } }))) return NextResponse.json({ error: 'Студент не найден' }, { status: 404 });
    const temporaryPassword = action === 'reset-password' ? randomBytes(18).toString('base64url') : null;
    const data = temporaryPassword
      ? { passwordHash: await bcrypt.hash(temporaryPassword, 10), sessionVersion: { increment: 1 } }
      : { isBlocked: action === 'block', sessionVersion: { increment: 1 } };
    const changed = await db.$transaction(async tx => {
      const update = await tx.user.updateMany({ where, data });
      if (update.count) await tx.authAttempt.deleteMany({ where: { userId: id } });
      return update.count;
    });
    if (!changed) return NextResponse.json({ error: 'Студент не найден' }, { status: 404 });
    console.info(JSON.stringify({ event: 'student_account_changed', action, actor: owner.userId, student: id }));
    return NextResponse.json({ success: true, ...(temporaryPassword ? { temporaryPassword } : {}) }, { headers: { 'Cache-Control': 'no-store' } });
  } catch {
    console.error('Student account operation failed');
    return NextResponse.json({ error: 'Не удалось обновить аккаунт' }, { status: 500 });
  }
}
