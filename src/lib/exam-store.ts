import { NextResponse } from 'next/server';
import type { AuthenticatedUser } from './auth';
import { db } from './db';
import { EXAM_DURATION_MS, examInfo, isTimedExam, type ExamModule } from './exam';
import { activeLessonStep, summarizeTrackedLesson, trackedProgressStepSelect } from './lesson-steps';

export const examModuleSelect = { id: true, courseId: true, description: true } as const;

async function findAttempt(studentId: string, moduleId: string) {
  return db.examAttempt.findUnique({
    where: { studentId_moduleId: { studentId, moduleId } },
    select: { expiresAt: true },
  });
}

async function completedExam(studentId: string, moduleId: string) {
  const lessons = await db.lesson.findMany({
    where: { moduleId, orderIndex: { gte: 0 } },
    select: {
      steps: { where: activeLessonStep, select: trackedProgressStepSelect(studentId) },
      progress: { where: { studentId }, select: { isCompleted: true } },
    },
  });
  const eligible = lessons.map(lesson => summarizeTrackedLesson(lesson.steps, lesson.progress[0]?.isCompleted))
    .filter(lesson => lesson.totalSteps > 0);
  return eligible.length > 0 && eligible.every(lesson => lesson.isCompleted);
}

export async function getExamInfo(module: ExamModule, user: AuthenticatedUser | null) {
  if (!isTimedExam(module)) return null;
  const attempt = user?.role === 'STUDENT' ? await findAttempt(user.userId, module.id) : null;
  const now = new Date();
  const completed = user?.role === 'STUDENT' && (!attempt || attempt.expiresAt <= now)
    ? await completedExam(user.userId, module.id) : false;
  return examInfo(module.id, user?.role, attempt?.expiresAt ?? null, completed, now);
}

export async function startExam(module: ExamModule, user: AuthenticatedUser) {
  const status = await getExamInfo(module, user);
  if (!status || status.state !== 'ready') return status;
  const startedAt = new Date();
  // The compound key makes simultaneous starts idempotent. Never update the deadline.
  await db.examAttempt.createMany({
    data: { studentId: user.userId, moduleId: module.id, startedAt, expiresAt: new Date(startedAt.getTime() + EXAM_DURATION_MS) },
    skipDuplicates: true,
  });
  const attempt = await findAttempt(user.userId, module.id);
  if (!attempt) throw new Error('Exam attempt missing after creation');
  return examInfo(module.id, user.role, attempt.expiresAt, false, new Date());
}

export async function examWriteBlock(module: ExamModule, user: AuthenticatedUser) {
  if (!isTimedExam(module)) return null;
  if (user.role !== 'STUDENT') {
    return NextResponse.json({ error: 'Прохождение итоговой работы доступно ученикам.' }, { status: 403 });
  }
  const attempt = await findAttempt(user.userId, module.id);
  if (!attempt) {
    return NextResponse.json({ error: 'Сначала начните итоговую работу.' }, { status: 423 });
  }
  if (attempt.expiresAt <= new Date()) {
    return NextResponse.json({ error: 'Время итоговой работы истекло. Ответы больше не принимаются.' }, { status: 423 });
  }
  return null;
}
