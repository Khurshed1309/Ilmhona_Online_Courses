import { summarizeStudyCounts } from './study-metrics';
import { isStepikStep, readStepik } from './stepik';

// Published lesson steps use nonnegative positions. Archived Python exercises
// retain their IDs, attempts and teacher assignments, but not a place in the lesson.
export const activeLessonStep = { orderIndex: { gte: 0 } };

export const progressStepSelect = { id: true, stepType: true, quizData: true, maxScore: true } as const;

type ProgressStep = { id: string; stepType: string; quizData: string | null; maxScore?: number };

// Active and credit-bearing are different; unavailable imported exercises
// stay visible and keep their original positions and any stored history.
export function countsTowardLesson(step: ProgressStep): boolean {
  return !isStepikStep(step.id) || step.stepType === 'THEORY' || step.stepType === 'VIDEO'
    || readStepik(step.id, step.quizData)?.grading === 'verified';
}

export function summarizeLessonProgress(
  eligible: readonly { id: string }[],
  completed: (stepId: string) => boolean,
  previouslyCompleted = false,
) {
  const totalSteps = eligible.length;
  const completedSteps = eligible.reduce((count, step) => count + Number(completed(step.id)), 0);
  const allDone = totalSteps > 0 && completedSteps === totalSteps;
  const percent = allDone ? 100 : totalSteps > 0 ? Math.min(99, Math.round(completedSteps / totalSteps * 100)) : 0;
  const isCompleted = totalSteps > 0 && (previouslyCompleted || allDone);
  const status = totalSteps === 0 ? 'UNAVAILABLE' : isCompleted ? 'COMPLETED' : completedSteps > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';
  return { totalSteps, completedSteps, percent, isCompleted, status } as const;
}

export function measureStudy(steps: readonly ProgressStep[], completed: (id: string) => boolean, score: (id: string) => number = () => 0) {
  return summarizeStudyCounts(steps.map(step => ({
    eligible: countsTowardLesson(step),
    completed: completed(step.id),
    exercise: !['THEORY', 'VIDEO', 'SUMMARY'].includes(step.stepType),
    score: score(step.id),
    maxScore: step.maxScore,
  })));
}

export function trackedProgressStepSelect(studentId?: string) {
  return {
    ...progressStepSelect,
    progress: { where: { studentId: { in: studentId ? [studentId] : [] }, isCompleted: true }, select: { stepId: true, score: true } },
  } as const;
}

export function summarizeTrackedLesson(
  steps: readonly (ProgressStep & { progress: readonly { score?: number }[] })[],
  previouslyCompleted = false,
) {
  const done = new Set(steps.filter(step => step.progress.length > 0).map(step => step.id));
  const scores = new Map(steps.map(step => [step.id, step.progress[0]?.score ?? 0]));
  return {
    ...summarizeLessonProgress(steps.filter(countsTowardLesson), id => done.has(id), previouslyCompleted),
    study: measureStudy(steps, id => done.has(id), id => scores.get(id) ?? 0),
  };
}
