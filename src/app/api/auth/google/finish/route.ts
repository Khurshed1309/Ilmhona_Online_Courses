import { demoEmailAllowed } from '@/lib/auth-demo';
import bcrypt from 'bcryptjs';
import { createSession } from '@/lib/auth';
import { consumeCode, sendCode } from '@/lib/auth-challenge';
import { clearGoogleGrant, readGoogleGrant } from '@/lib/auth-google';
import { AuthError, authPost, emailAddress, rate, secretToken } from '@/lib/auth-security';
import { db } from '@/lib/db';

export const POST = authPost(async (request, data) => {
  const identity = await readGoogleGrant();
  const email = emailAddress(identity.email);
  if (!demoEmailAllowed(email)) throw new AuthError('Вход недоступен.', 403);
  await rate('google-finish', identity.subject, 20, 15);
  const existing = await db.user.findUnique({ where: { email } });
  if (data.action === 'send' && !identity.authoritative) return sendCode(request, 'google', email, identity.subject);
  if (data.action === 'link') {
    if (!existing || existing.googleSubject || typeof data.password !== 'string' || data.password.length > 256 ||
        !await bcrypt.compare(data.password, existing.passwordHash)) {
      throw new AuthError('Не удалось привязать Google. Проверьте пароль или войдите обычным способом.', 401);
    }
    const link = (tx: Pick<typeof db, 'user'>) => tx.user.update({
      where: { id: existing.id, sessionVersion: existing.sessionVersion, AND: { googleSubject: null } },
      data: { googleSubject: identity.subject, sessionVersion: { increment: 1 } },
    });
    const user = identity.authoritative ? await link(db)
      : await consumeCode('google', data.code, (tx, proof) => {
          if (proof.email !== email) throw new AuthError('Код относится к другому адресу.');
          return link(tx);
        }, identity.subject);
    await clearGoogleGrant();
    await createSession(user);
    return { next: user.profilePending ? '/account?setup=1' : user.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard' };
  }
  if (existing) throw new AuthError('Подтвердите связь с существующим аккаунтом его паролем.', 409);
  if (data.action !== 'create') throw new AuthError('Выберите способ продолжения.');

  // A Google-only account has no usable password until recovery sets one.
  const passwordHash = await bcrypt.hash(secretToken(), 12);
  const newAccount = { name: identity.name, email, emailVerifiedAt: new Date(),
    googleSubject: identity.subject, passwordHash, profilePending: true, role: 'STUDENT' };
  const user = identity.authoritative
    ? await db.user.create({ data: newAccount })
    : await consumeCode('google', data.code, (tx, proof) => {
        if (proof.email !== email) throw new AuthError('Код относится к другому адресу.');
        return tx.user.create({ data: newAccount });
      }, identity.subject);
  await clearGoogleGrant();
  await createSession(user);
  return { next: '/account?setup=1' };
});
