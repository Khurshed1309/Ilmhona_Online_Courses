import { randomInt, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { AuthChallenge, Prisma } from '@prisma/client';
import { authCookie } from './auth';
import { db } from './db';
import { AuthError, clientAddress, digest, rate, secretToken } from './auth-security';
import { sendAuthMail } from './auth-mail';

const COOKIE = 'ilmhona_auth_challenge';
const otpMinutes = 10;
const validCode = /^[0-9]{6}$/;

export async function sendCode(request: Request, purpose: string, email: string, subject?: string) {
  const jar = await cookies();
  const previousId = jar.get(COOKIE)?.value;
  const now = new Date();
  // Cooldown follows the mailbox across browsers, including after an address edit.
  await rate('mail-cooldown', email, 1, 1);
  await rate('mail-address', email, 5, 60);
  await rate('mail-client', clientAddress(request), 20, 60);
  if (randomInt(32) === 0) {
    await db.$transaction([
      db.authChallenge.deleteMany({ where: { expiresAt: { lt: now } } }),
      db.authRateLimit.deleteMany({ where: { expiresAt: { lt: now } } }),
    ]);
  }
  const id = secretToken();
  const code = String(randomInt(1_000_000)).padStart(6, '0');
  await db.authChallenge.create({ data: { id, purpose, email, subject,
    digest: digest(id, code), expiresAt: new Date(now.getTime() + otpMinutes * 60000) } });
  try {
    await sendAuthMail(email, 'code', code);
  } catch (error) {
    await db.authChallenge.deleteMany({ where: { id } });
    throw error;
  }
  if (previousId) await db.authChallenge.deleteMany({ where: { id: previousId } });
  jar.set(COOKIE, id, authCookie(otpMinutes * 60));
  return { sent: true, resendAfter: 60 };
}

export async function consumeCode<T>(purpose: string, code: unknown, action: (tx: Prisma.TransactionClient, row: AuthChallenge) => Promise<T>, expectedSubject?: string) {
  const id = (await cookies()).get(COOKIE)?.value;
  if (!id || typeof code !== 'string' || !validCode.test(code)) throw new AuthError('Введите шестизначный код из письма.');
  const result = await db.$transaction(async tx => {
    const attempted = await tx.authChallenge.updateMany({
      where: { id, purpose, expiresAt: { gt: new Date() }, attempts: { lt: 5 } },
      data: { attempts: { increment: 1 } },
    });
    if (!attempted.count) return null;
    const row = await tx.authChallenge.findUnique({ where: { id } });
    if (!row || (row.subject ?? undefined) !== expectedSubject ||
        !timingSafeEqual(Buffer.from(row.digest, 'hex'), Buffer.from(digest(id, code), 'hex'))) return null;
    await tx.authChallenge.delete({ where: { id } });
    return { value: await action(tx, row) };
  });
  if (!result) throw new AuthError('Код неверен или больше не действует. Проверьте письмо или запросите новый код.');
  (await cookies()).delete(COOKIE);
  return result.value;
}
