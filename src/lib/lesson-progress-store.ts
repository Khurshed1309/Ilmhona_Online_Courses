import { db } from '@/lib/db';
import { activeLessonStep, summarizeTrackedLesson, trackedProgressStepSelect } from '@/lib/lesson-steps';

export async function refreshLessonProgress(studentId: string, lessonId: string) {
  const key = { studentId_lessonId: { studentId, lessonId } };
  const [steps, previous] = await Promise.all([
    db.lessonStep.findMany({
      where: { lessonId, ...activeLessonStep },
      select: trackedProgressStepSelect(studentId),
    }),
    db.lessonProgress.findUnique({ where: key, select: { isCompleted: true, completedAt: true } }),
  ]);
  const result = summarizeTrackedLesson(steps, previous?.isCompleted);
  if (result.totalSteps > 0) {
    const { totalSteps, completedSteps, percent, isCompleted } = result;
    const data = { totalSteps, completedSteps, percent, isCompleted,
      completedAt: isCompleted ? previous?.completedAt ?? new Date() : undefined };
    await db.lessonProgress.upsert({ where: key, update: data, create: { studentId, lessonId, ...data } });
  }
  return result;
}
