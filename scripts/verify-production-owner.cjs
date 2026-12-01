// Stop before touching the schema if the operator has not prepared the release.
const { PrismaClient } = require('@prisma/client');
const { normalizeLogin, validPassword } = require('../src/lib/account-login.cjs');

async function main() {
  if (process.env.ILMHONA_PRODUCTION_RELEASE_APPROVED !== '1') {
    throw new Error('Production release is not approved. Verify backup and owner configuration first.');
  }
  if (process.env.NODE_ENV !== 'production' || process.env.ILMHONA_RENDER_PREVIEW === '1') {
    throw new Error('Production launcher requires a production environment, not a preview.');
  }
  if (process.env.PYTHON_CURRICULUM !== 'stepik') {
    throw new Error('Set PYTHON_CURRICULUM=stepik to publish the reviewed Python curriculum.');
  }
  if (!process.env.DATABASE_URL || !process.env.DATABASE_URL_UNPOOLED ||
      !process.env.JWT_SECRET?.trim() || process.env.JWT_SECRET.trim() === 'cpp_platform_fallback_secret_key_314159') {
    throw new Error('Configure production database and a private JWT_SECRET.');
  }
  const db = new PrismaClient();
  try {
    const [tables] = await db.$queryRaw`SELECT to_regclass('"User"')::text AS users, to_regclass('"PlatformOwner"')::text AS owners`;
    if (!tables?.users) throw new Error('Existing production account table not found; refusing to initialize an unknown database.');
    if (tables.owners) {
      const owner = await db.platformOwner.findUnique({ where: { id: 'owner' }, include: { user: true } });
      if (owner) {
        if (owner.user.role !== 'TEACHER' || owner.user.isBlocked) throw new Error('Stored owner cannot access teacher routes.');
        return;
      }
    }
    if (process.argv.includes('--after')) throw new Error('No teacher owner configured after migration.');
    const login = normalizeLogin(process.env.ILMHONA_OWNER_LOGIN);
    const password = process.env.ILMHONA_OWNER_PASSWORD;
    const id = process.env.ILMHONA_OWNER_USER_ID?.trim();
    const email = process.env.ILMHONA_OWNER_LEGACY_EMAIL?.trim().toLowerCase();
    if (!login || !validPassword(password, 12) || (!id && !email)) {
      throw new Error('Before first production release, identify the existing teacher and configure a private owner login and password.');
    }
    // Query only existing columns so this works before schema migration.
    const users = id
      ? await db.$queryRaw`SELECT id, email, role::text AS role FROM "User" WHERE id = ${id}`
      : await db.$queryRaw`SELECT id, email, role::text AS role FROM "User" WHERE email = ${email}`;
    if (users.length !== 1 || users[0].role !== 'TEACHER' || (email && users[0].email !== email)) {
      throw new Error('Explicit existing teacher identity did not match. No migration performed.');
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch(error => {
  // Do not print connection strings, credentials or raw database error metadata.
  console.error('Production release preflight failed:', error.code ? 'database error' : error.message);
  process.exitCode = 1;
});
