// Pre-create the nullable OAuth identifier and its unique index atomically.
// Prisma db push otherwise stops on the generic unique-index warning on upgrades.
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
async function prepare() {
  await prisma.$transaction(async tx => {
    const [table] = await tx.$queryRaw`SELECT to_regclass('"User"')::text AS name`;
    if (!table.name) return;
    await tx.$executeRaw`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "googleSubject" TEXT`;
    await tx.$executeRaw`CREATE UNIQUE INDEX IF NOT EXISTS "User_googleSubject_key" ON "User" ("googleSubject")`;
    await tx.$executeRaw`ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "login" TEXT`;
    await tx.$executeRaw`CREATE UNIQUE INDEX IF NOT EXISTS "User_login_key" ON "User" ("login")`;
  });
}

prepare()
  .catch(() => {
    console.error('Could not prepare the authentication schema.');
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
