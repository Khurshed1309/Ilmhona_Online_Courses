import { createHmac, randomInt } from 'node:crypto';
import { db } from './db';

const WINDOW_SECONDS = 15 * 60;
const ATTEMPT_LIMIT = 8;

export async function reserveLoginAttempt(email: string): Promise<number> {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) throw new Error('JWT_SECRET is required');
  const key = createHmac('sha256', secret).update('login-email\0').update(email).digest('hex');

  // PostgreSQL serializes competing writes to the same key across processes.
  const reserved = await db.$queryRaw<{ retryAfter: number }[]>`
    INSERT INTO "LoginAttempt" ("key", "attempts", "expiresAt")
    VALUES (${key}, 1, statement_timestamp() + ${WINDOW_SECONDS}::int * interval '1 second')
    ON CONFLICT ("key") DO UPDATE
      SET "attempts" = CASE
            WHEN "LoginAttempt"."expiresAt" <= statement_timestamp() THEN 1
            ELSE "LoginAttempt"."attempts" + 1
          END,
          "expiresAt" = CASE
            WHEN "LoginAttempt"."expiresAt" <= statement_timestamp() THEN EXCLUDED."expiresAt"
            ELSE "LoginAttempt"."expiresAt"
          END
      WHERE "LoginAttempt"."expiresAt" <= statement_timestamp()
         OR "LoginAttempt"."attempts" < ${ATTEMPT_LIMIT}::int
    RETURNING 0 AS "retryAfter"
  `;
  if (reserved.length === 0) {
    const [current] = await db.$queryRaw<{ retryAfter: number }[]>`
      SELECT GREATEST(1, CEIL(EXTRACT(EPOCH FROM ("expiresAt" - statement_timestamp()))))::int AS "retryAfter"
      FROM "LoginAttempt" WHERE "key" = ${key}
    `;
    return current?.retryAfter ?? 1;
  }

  // Bounded cleanup on a small fraction of allowed requests. Expired keys can also be reused.
  if (randomInt(128) === 0) {
    try {
      await db.$executeRaw`
        DELETE FROM "LoginAttempt"
        WHERE "key" IN (
          SELECT "key" FROM "LoginAttempt" WHERE "expiresAt" <= statement_timestamp()
          ORDER BY "expiresAt" LIMIT 512 FOR UPDATE SKIP LOCKED
        )
      `;
    } catch {
      console.warn('Could not prune expired login attempts');
    }
  }
  return 0;
}
