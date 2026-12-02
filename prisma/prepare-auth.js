const { PrismaClient } = require('@prisma/client');

async function main() {
  const db = new PrismaClient();
  try {
    const [schema] = await db.$queryRaw`
      SELECT to_regclass('"LoginAttempt"') IS NOT NULL
        AND to_regclass('"LoginAttempt_expiresAt_idx"') IS NOT NULL AS ready
    `;
    if (schema.ready) return;
    await db.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(4264837)::text`;
      await tx.$executeRaw`
        CREATE TABLE IF NOT EXISTS "LoginAttempt" (
          "key" TEXT PRIMARY KEY,
          "attempts" INTEGER NOT NULL,
          "expiresAt" TIMESTAMPTZ(3) NOT NULL
        )
      `;
      await tx.$executeRaw`
        CREATE INDEX IF NOT EXISTS "LoginAttempt_expiresAt_idx"
          ON "LoginAttempt" ("expiresAt")
      `;
    });
  } finally {
    await db.$disconnect();
  }
}

main().catch(() => {
  console.error('Could not initialize login protection schema');
  process.exitCode = 1;
});
