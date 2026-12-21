const { PrismaClient } = require('@prisma/client');
const { isDatabaseUnavailable } = require('../src/lib/database-connectivity.cjs');

async function main() {
  const db = new PrismaClient({ log: [] });
  try {
    await db.$queryRaw`SELECT 1`;
  } catch (error) {
    process.exitCode = isDatabaseUnavailable(error) ? 75 : 1;
    if (process.exitCode === 1) console.error('Render database configuration check failed.');
  } finally {
    await db.$disconnect();
  }
}

main().catch(() => {
  console.error('Render database check could not run.');
  process.exitCode = 1;
});
