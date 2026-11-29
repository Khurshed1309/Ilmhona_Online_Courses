import { demoEmailAllowed } from '@/lib/auth-demo';
import bcrypt from 'bcryptjs';
import { createSession } from '@/lib/auth';
import { consumeCode, sendCode } from '@/lib/auth-challenge';
import { groupFields, profileName } from '@/lib/auth-profile';
import { AuthError, authPost, emailAddress, newPassword } from '@/lib/auth-security';

export const POST = authPost(async (request, data) => {
  if (data.role !== undefined && data.role !== 'STUDENT') {
    throw new AuthError('Для роли преподавателя требуется одобрение администратора.', 403);
  }
  if (data.action === 'send') return sendCode(request, 'register', emailAddress(data.email));
  if (data.action !== 'confirm') throw new AuthError('Начните с подтверждения почты.');
  const name = profileName(data.name);
  const password = newPassword(data.password);
  const user = await consumeCode('register', data.code, async (tx, proof) => {
    if (!demoEmailAllowed(proof.email)) throw new AuthError('Этот адрес недоступен.');
    const group = await groupFields(tx, data.inviteCode);
    return tx.user.create({ data: {
      ...group, name, email: proof.email, emailVerifiedAt: new Date(),
      passwordHash: await bcrypt.hash(password, 12), role: 'STUDENT',
    } });
  });
  await createSession(user);
  return { success: true };
});
