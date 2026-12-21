import { createHmac, randomInt } from 'node:crypto';
import { NextResponse } from 'next/server';
import { db } from './db';

const windowSeconds = 300;
const limits = {
  login: { total: 600, identity: 8 },
  register: { total: 90, identity: 4 },
  execution: { total: 150, identity: 30 },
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

export async function checkAuthLimit(action: keyof typeof limits, identity: string) {
  // Independent of client-controlled forwarding headers. The endpoint limit
  // bounds both work and the rows created by attempts using fresh addresses.
  const digest = createHmac('sha256', process.env.JWT_SECRET!.trim()).update(identity).digest('hex');
  const limit = limits[action];
  if (randomInt(64) === 0) {
    await db.$executeRaw`DELETE FROM "AuthRateBucket" WHERE "expiresAt" <= CURRENT_TIMESTAMP`;
  }
  if (await consume(action, limit.total) && await consume(action + ':' + digest, limit.identity)) return null;
  console.warn(JSON.stringify({ event: 'rate_limit', operation: action }));
  return NextResponse.json({ error: 'Слишком много попыток. Повторите через несколько минут.' }, {
    status: 429,
    headers: { 'Retry-After': String(windowSeconds), 'Cache-Control': 'no-store' },
  });
}
