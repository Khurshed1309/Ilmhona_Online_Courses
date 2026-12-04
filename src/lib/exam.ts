export const EXAM_DURATION_MS = 4 * 60 * 60 * 1000;

export type ExamState = 'sign_in' | 'ready' | 'active' | 'expired' | 'completed' | 'review';
export type ExamInfo = {
  moduleId: string;
  state: ExamState;
  expiresAt: string | null;
  serverNow: string;
};

export type ExamModule = { id: string; courseId: string; description: string | null };

export function isTimedExam(module: ExamModule) {
  // The importer sets this marker from the source section's is_exam flag.
  return module.courseId === 'stepik-58852-course' && module.description === 'Проверочная работа';
}

export function examInfo(moduleId: string, role: string | undefined, expiresAt: Date | null, completed: boolean, now: Date): ExamInfo {
  const state = !role ? 'sign_in' : role !== 'STUDENT' ? 'review'
    : expiresAt && expiresAt > now ? 'active'
    : completed ? 'completed' : expiresAt ? 'expired' : 'ready';
  return { moduleId, state, expiresAt: expiresAt?.toISOString() ?? null, serverNow: now.toISOString() };
}

export const examLabels: Record<ExamState, string> = {
  sign_in: 'Войдите для прохождения',
  ready: 'Одна попытка · 4 часа',
  active: 'Попытка идёт',
  expired: 'Время вышло',
  completed: 'Пройдена',
  review: 'Просмотр',
};
