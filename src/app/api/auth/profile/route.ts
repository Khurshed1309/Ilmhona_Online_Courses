import { db } from '@/lib/db';
import { readSession } from '@/lib/auth';
import { AuthError, authPost } from '@/lib/auth-security';
import { groupFields, profileName } from '@/lib/auth-profile';

export const POST = authPost(async (_request, data) => {
  const session = await readSession();
  if (!session) throw new AuthError('Сначала войдите в аккаунт.', 401);
  const name = profileName(data.name);
  await db.$transaction(async tx => {
    const user = await tx.user.findUnique({ where: session });
    if (!user || !user.profilePending || user.role !== 'STUDENT') throw new AuthError('Настройка профиля недоступна.', 403);
    const group = await groupFields(tx, data.inviteCode);
    await tx.user.update({ where: { ...session, profilePending: true }, data: { ...group, name, profilePending: false } });
  });
  return { success: true };
});
