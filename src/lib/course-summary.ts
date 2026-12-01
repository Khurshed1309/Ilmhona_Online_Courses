// Keep the dashboard summary and full course catalog consistent.
type StoredProgress = {
  isCompleted: boolean;
  completedSteps?: number | null;
  percent?: number | null;
};

export function summarizeLessonProgress(totalSteps: number, progress?: StoredProgress) {
  const completedSteps = progress?.completedSteps
    ?? (progress?.isCompleted ? totalSteps : Math.round(((progress?.percent ?? 0) / 100) * totalSteps));
  const percent = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;
  const status = progress?.isCompleted || percent >= 100
    ? 'COMPLETED'
    : completedSteps > 0 ? 'IN_PROGRESS' : 'NOT_STARTED';

  return { totalSteps, completedSteps, percent, status, isCompleted: status === 'COMPLETED' };
}
