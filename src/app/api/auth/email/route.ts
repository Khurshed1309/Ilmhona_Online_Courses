import bcrypt from 'bcryptjs';
import { createSession, readSession } from '@/lib/auth';
import { consumeCode, sendCode } from '@/lib/auth-challenge';
import { AuthError, authPost, emailAddress, rate } from '@/lib/auth-security';
import { db } from '@/lib/db';

export const POST = authPost(async (request, data) => {
  const session = await readSession();
  const user = session && await db.user.findUnique({ where: session });
  if (!user) throw new AuthError('Сначала войдите в аккаунт.', 401);
  if (user.emailVerifiedAt) return { verified: true };
  const subject = user.id + ':' + user.sessionVersion;
  if (data.action === 'send') {
    await rate('legacy-user', user.id, 8, 60);
    if (typeof data.password !== 'string' || data.password.length > 256 || !await bcrypt.compare(data.password, user.passwordHash)) {
      throw new AuthError('Проверьте текущий пароль.', 401);
    }
    const email = emailAddress(data.email);
    return sendCode(request, 'legacy', email, subject);
  }
  if (data.action !== 'confirm') throw new AuthError('Сначала запросите код.');
  const confirmed = await consumeCode('legacy', data.code, (tx, proof) => tx.user.update({
    where: { id: user.id, sessionVersion: user.sessionVersion, emailVerifiedAt: null },
    data: { email: proof.email, emailVerifiedAt: new Date(), sessionVersion: { increment: 1 } },
  }), subject);
  await createSession(confirmed);
  return { verified: true };
});
