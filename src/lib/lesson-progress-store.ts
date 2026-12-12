import type { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { activeLessonStep, summarizeTrackedLesson, trackedProgressStepSelect } from '@/lib/lesson-steps';

export async function refreshLessonProgress(studentId: string, lessonId: string) {
  return db.$transaction(tx => refreshLessonProgressInTransaction(tx, studentId, lessonId));
}

export async function refreshLessonProgressInTransaction(tx: Prisma.TransactionClient, studentId: string, lessonId: string, resetCompletion = false) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${JSON.stringify([studentId, 'lesson:' + lessonId])},0))::text`;
  const key = { studentId_lessonId: { studentId, lessonId } };
  const [steps, previous] = await Promise.all([
    tx.lessonStep.findMany({
      where: { lessonId, ...activeLessonStep },
      select: trackedProgressStepSelect(studentId),
    }),
    tx.lessonProgress.findUnique({ where: key, select: { isCompleted: true, completedAt: true } }),
  ]);
  const result = summarizeTrackedLesson(steps, !resetCompletion && previous?.isCompleted);
  if (result.totalSteps > 0) {
    const { totalSteps, completedSteps, percent, isCompleted } = result;
    const data = { totalSteps, completedSteps, percent, isCompleted,
      completedAt: isCompleted ? previous?.completedAt ?? new Date() : resetCompletion ? null : undefined };
    await tx.lessonProgress.upsert({ where: key, update: data, create: { studentId, lessonId, ...data } });
  }
  return result;
}
