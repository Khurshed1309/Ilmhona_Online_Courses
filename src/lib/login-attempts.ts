import { db } from './db';

// Atomic, per-account, persistent limits. Unknown usernames cannot allocate rows.
export async function admitLogin(userId: string): Promise<boolean> {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "AuthAttempt" ("userId", "count", "expiresAt") VALUES (${userId}, 1, ${expiresAt})
    ON CONFLICT ("userId") DO UPDATE SET
      "count" = CASE WHEN "AuthAttempt"."expiresAt" <= ${now} THEN 1 ELSE LEAST("AuthAttempt"."count" + 1, 1000) END,
      "expiresAt" = CASE WHEN "AuthAttempt"."expiresAt" <= ${now} THEN ${expiresAt} ELSE "AuthAttempt"."expiresAt" END
    RETURNING "count"`;
  return rows[0]?.count <= 12;
}
export async function clearLoginAttempts(userId: string) {
  await db.authAttempt.deleteMany({ where: { userId } });
}
