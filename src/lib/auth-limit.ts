import { createHmac, randomInt } from 'node:crypto';
import { isIP } from 'node:net';
import { NextResponse } from 'next/server';
import { db } from './db';

const windowSeconds = 300;
const limits = {
  login: { total: 600, identity: 8, source: 40 },
  register: { total: 90, identity: 4, source: 12 },
};

export function isPublishedDemoPassword(email: string, password: string): boolean {
  return (
    (email === 'teacher@cpp-edu.ru' && password === 'teacher123') ||
    (['dmitry', 'elena', 'maxim', 'anna'].some(name => email === name + '@cpp-edu.ru') && password === 'student123')
  );
}

async function consume(key: string, limit: number): Promise<boolean> {
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "AuthRateBucket" ("key", "count", "expiresAt")
    VALUES (${key}, 1, CURRENT_TIMESTAMP + ${windowSeconds} * interval '1 second')
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "AuthRateBucket"."expiresAt" <= CURRENT_TIMESTAMP THEN 1
                     ELSE "AuthRateBucket"."count" + 1 END,
      "expiresAt" = CASE WHEN "AuthRateBucket"."expiresAt" <= CURRENT_TIMESTAMP THEN EXCLUDED."expiresAt"
                         ELSE "AuthRateBucket"."expiresAt" END
    WHERE "AuthRateBucket"."expiresAt" <= CURRENT_TIMESTAMP OR "AuthRateBucket"."count" < ${limit}
    RETURNING "count"`;
  return rows.length === 1;
}

export async function checkAuthLimit(action: keyof typeof limits, email: string, headers: Headers) {
  // Only a locked-down ingress that replaces this header may opt into IP limits.
  const trustedIngress = process.env.ILMHONA_TRUST_PROXY_CLIENT_IP === '1';
  const source = trustedIngress ? headers.get('x-ilmhona-client-ip') : null;
  if (trustedIngress && (!source || !isIP(source))) {
    return NextResponse.json({ error: 'Вход временно недоступен: ошибка настройки прокси.' }, { status: 503 });
  }
  const digest = (value: string) => createHmac('sha256', process.env.JWT_SECRET!.trim())
    .update(value).digest('hex');
  const limit = limits[action];
  if (randomInt(64) === 0) {
    await db.$executeRaw`DELETE FROM "AuthRateBucket" WHERE "expiresAt" <= CURRENT_TIMESTAMP`;
  }
  // Apply the source quota before consuming the shared bucket, so one user of
  // an ingress address cannot exhaust the entire site's capacity alone.
  if ((!source || await consume(action + ':src:' + digest(source), limit.source))
    && await consume(action, limit.total)
    && await consume((source ? action + ':id:' + digest(JSON.stringify([source, email])) : action + ':' + digest(email)), limit.identity)) return null;
  return NextResponse.json({ error: 'Слишком много попыток. Повторите через несколько минут.' }, {
    status: 429,
    headers: { 'Retry-After': String(windowSeconds), 'Cache-Control': 'no-store' },
  });
}
