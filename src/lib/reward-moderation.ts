import type { Prisma } from '@prisma/client';

export function rewardTaskKey(stepId?: string | null, assignmentId?: string | null, assignedStepId?: string | null) {
  const step = stepId || assignedStepId;
  return step ? 'step:' + step : assignmentId ? 'assignment:' + assignmentId : null;
}
export function rewardWhere(studentId: string, taskKey: string) {
  return { studentId_taskKey: { studentId, taskKey } };
}
export async function lockRewardTask(tx: Prisma.TransactionClient, studentId: string, taskKey: string) {
  // Preserve the existing per-step lock namespace, including linked homework.
  const key = JSON.stringify([studentId, taskKey.startsWith('step:') ? taskKey.slice(5) : taskKey]);
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${key},0))::text`;
}
export function isRewardRevoked(reward: { points: number; revokedById?: string | null } | null) {
  return reward?.points === 0 && !!reward.revokedById;
}
export function revocationFeedback(reason?: string | null) {
  return 'Зачёт аннулирован преподавателем. Повторная отправка не возвращает баллы. ' + (reason || '');
}
export function rewardReviewInfo(reward: {
  points: number; revokedById: string | null; revokedPoints: number | null;
  revokedAt: Date | null; revocationReason: string | null;
} | null, teacherId: string) {
  const locked = isRewardRevoked(reward);
  return {
    points: reward?.points ?? 0, locked,
    revokedPoints: locked ? reward?.revokedPoints ?? 0 : 0,
    revokedAt: locked ? reward?.revokedAt : null,
    reason: locked ? reward?.revocationReason : null,
    canRestore: locked && reward?.revokedById === teacherId,
  };
}
