import { demoEmailAllowed } from '@/lib/auth-demo';
import bcrypt from 'bcryptjs';
import { after } from 'next/server';
import { db } from '@/lib/db';
import { sendAuthMail, emailEnabled } from '@/lib/auth-mail';
import { appOrigin, AuthError, authPost, clientAddress, digest, emailAddress, newPassword, rate, secretToken } from '@/lib/auth-security';

export const POST = authPost(async (request, data) => {
  if (data.action === 'send') {
    const email = emailAddress(data.email);
    if (!emailEnabled()) throw new AuthError('Восстановление по почте временно недоступно.', 503);
    const origin = appOrigin(request);
    await rate('reset-client', clientAddress(request), 20, 60);
    // The same response, rate limits and lookup path apply to every address.
    try { await rate('reset-address', email, 3, 60); } catch (error) {
      if (error instanceof AuthError && error.status === 429) return { sent: true };
      throw error;
    }
    after(async () => {
      try {
        const user = await db.user.findUnique({ where: { email }, select: { id: true, emailVerifiedAt: true, sessionVersion: true } });
        if (!user?.emailVerifiedAt || !demoEmailAllowed(email)) return;
        const token = secretToken();
        const id = digest('reset-id', token);
        await db.authChallenge.create({ data: {
          id, purpose: 'reset', email, subject: user.id + ':' + user.sessionVersion,
          digest: id, expiresAt: new Date(Date.now() + 20 * 60_000),
        } });
        try { await sendAuthMail(email, 'reset', origin + '/reset-password#' + token); }
        catch { await db.authChallenge.deleteMany({ where: { id } }); }
      } catch { console.error('Password recovery delivery failed'); }
    });
    return { sent: true };
  }

  if (data.action !== 'confirm' || typeof data.token !== 'string' || !/^[\w-]{43}$/.test(data.token)) {
    throw new AuthError('Запросите новую ссылку для восстановления.');
  }
  await rate('reset-confirm-client', clientAddress(request), 40, 15);
  const password = newPassword(data.password);
  const id = digest('reset-id', data.token);
  const changed = await db.$transaction(async tx => {
    const proof = await tx.authChallenge.findUnique({ where: { id, purpose: 'reset', expiresAt: { gt: new Date() } } });
    if (!proof?.subject) return false;
    const removed = await tx.authChallenge.deleteMany({ where: { id, expiresAt: { gt: new Date() } } });
    if (removed.count !== 1) return false;
    const [userId, version] = proof.subject.split(':');
    const result = await tx.user.updateMany({
      where: { id: userId, email: proof.email, emailVerifiedAt: { not: null }, sessionVersion: Number(version) },
      data: { passwordHash: await bcrypt.hash(password, 12), sessionVersion: { increment: 1 } },
    });
    return result.count === 1;
  });
  if (!changed) throw new AuthError('Ссылка истекла или уже использована. Запросите новую.');
  return { success: true };
});
