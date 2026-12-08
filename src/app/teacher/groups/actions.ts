'use server';
import { randomBytes } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getCurrentUser } from '@/lib/auth';
import { publishedStepWhere } from '@/lib/published-study';
import { db } from '@/lib/db';

export async function manageGroup(data: FormData) {
  const user = await getCurrentUser();
  if (user?.role !== 'TEACHER') redirect('/login');
  const action = data.get('action');
  const name = String(data.get('name') || '').trim();
  const groupId = String(data.get('group') || '');
  const ids = [...new Set(data.getAll('student').map(String))];
  if ((action === 'create' || action === 'rename') && (!name || name.length > 100))
    redirect('/teacher/groups?result=name');
  const result = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${user.userId},0))::text`;
    if (action === 'create') {
      await tx.group.create({
        data: { teacherId: user.userId, name, code: randomBytes(12).toString('hex').toUpperCase() },
      });
      return 'ok';
    }
    if (action === 'difficulty') {
      const stepId = String(data.get('step') || ''),
        points = Number(data.get('points'));
      if (![10, 20, 40, 80].includes(points)) return 'task';
      const owner = await tx.platformOwner.findUnique({ where: { id: 'owner' } });
      const scope =
        owner?.userId === user.userId ? {} : { lesson: { module: { course: { authorId: user.userId } } } };
      const updated = await tx.lessonStep.updateMany({
        where: {
          id: stepId,
          AND: [publishedStepWhere, scope],
          orderIndex: { gte: 0 },
          maxScore: { gt: 0 },
          stepType: { notIn: ['THEORY', 'VIDEO', 'SUMMARY'] },
        },
        data: { rewardPointsOverride: points },
      });
      return updated.count ? 'ok' : 'task';
    }
    const where = { id: groupId, teacherId: user.userId, archivedAt: null };
    if (!(await tx.group.findFirst({ where, select: { id: true } }))) return 'group';
    if (action === 'homework') {
      const stepId = String(data.get('step') || ''),
        date = String(data.get('deadline') || '');
      const deadline = date ? new Date(date + 'T23:59:59+05:00') : null;
      if (deadline && !Number.isFinite(deadline.getTime())) return 'deadline';
      const step = await tx.lessonStep.findFirst({
        where: { id: stepId, stepType: 'CODE_PRACTICE', orderIndex: { gte: 0 }, ...publishedStepWhere },
        include: { lesson: true },
      });
      if (!step || !step.testCases || step.testCases === '[]') return 'task';
      await tx.assignment.create({
        data: {
          title: step.title,
          description: step.content,
          stepId,
          groupId,
          moduleId: step.lesson.moduleId,
          lessonId: step.lessonId,
          maxScore: step.maxScore,
          starterCode: step.starterCode,
          deadline,
        },
      });
      return 'ok';
    }
    if (action === 'rename') await tx.group.update({ where, data: { name } });
    else if (action === 'archive') {
      if ((await tx.group.count({ where: { teacherId: user.userId, archivedAt: null } })) <= 1) return 'last';
      await tx.group.update({ where, data: { archivedAt: new Date() } });
    } else if (action === 'move') {
      if (!ids.length || ids.length > 500) return 'selection';
      const owner = await tx.platformOwner.findUnique({ where: { id: 'owner' } });
      const students = {
        role: 'STUDENT',
        id: { in: ids },
        OR: [
          { group: { teacherId: user.userId } },
          ...(owner?.userId === user.userId ? [{ groupId: null }] : []),
        ],
      };
      if ((await tx.user.count({ where: students })) !== ids.length) return 'selection';
      const moved = await tx.user.updateMany({ where: students, data: { groupId, groupCode: null } });
      if (moved.count !== ids.length) throw new Error('Состав группы изменился. Обновите страницу.');
    } else return 'group';
    return 'ok';
  });
  revalidatePath('/teacher/groups');
  redirect('/teacher/groups?result=' + result);
}
