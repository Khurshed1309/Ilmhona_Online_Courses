// Idempotent migration. Never guess the teacher's identity, and never select demo accounts automatically.
const { PrismaClient } = require('@prisma/client');
const { randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { normalizeLogin, validPassword, legacyLoginBase } = require('../src/lib/account-login.cjs');

async function configureSingleTeacher(prisma, env = process.env) {
  const requestedLogin = env.ILMHONA_OWNER_LOGIN?.trim();
  const password = env.ILMHONA_OWNER_PASSWORD;
  const requestedId = env.ILMHONA_OWNER_USER_ID?.trim();
  const requestedEmail = env.ILMHONA_OWNER_LEGACY_EMAIL?.trim().toLowerCase();
  const requireExisting = env.ILMHONA_SINGLE_TEACHER === '1';
  const configured = Boolean(requestedLogin || password || requestedId || requestedEmail);
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214053)::text`;
    let owner = await tx.platformOwner.findUnique({ where: { id: 'owner' }, include: { user: true } });
    if (!owner && requireExisting && !requestedId && !requestedEmail) {
      throw new Error('Select the existing teacher account explicitly before the first production startup.');
    }
    if (!owner && configured) {
      const login = normalizeLogin(requestedLogin);
      if (!login || !validPassword(password, 12)) {
        throw new Error('Owner setup requires a valid ILMHONA_OWNER_LOGIN and a private password of at least 12 characters.');
      }
      const existing = requestedId ? await tx.user.findUnique({ where: { id: requestedId } })
        : requestedEmail ? await tx.user.findUnique({ where: { email: requestedEmail } }) : null;
      if ((requestedId || requestedEmail) && (!existing || existing.role !== 'TEACHER' ||
          (requestedEmail && existing.email !== requestedEmail))) throw new Error('Owner setup requires an exact existing teacher account.');
      const collision = await tx.user.findUnique({ where: { login } });
      if (collision && collision.id !== existing?.id) throw new Error('Owner login is already occupied; choose a new unique login.');
      const passwordHash = await bcrypt.hash(password, 12);
      const user = existing
        ? await tx.user.update({ where: { id: existing.id }, data: { login, passwordHash, isBlocked: false, sessionVersion: { increment: 1 } } })
        : await tx.user.create({ data: { login, name: 'Преподаватель', passwordHash, role: 'TEACHER' } });
      await tx.authAttempt.deleteMany({ where: { userId: user.id } });
      owner = await tx.platformOwner.create({ data: { id: 'owner', userId: user.id }, include: { user: true } });
    }
    if (owner && (owner.user.role !== 'TEACHER' || owner.user.isBlocked ||
        (requestedId && requestedId !== owner.userId) ||
        (requestedEmail && requestedEmail !== owner.user.email) ||
        (requestedLogin && normalizeLogin(requestedLogin) !== owner.user.login))) {
      throw new Error('The configured owner does not match the stored owner. Refusing to change privileged ownership.');
    }
    // Stable unique logins for legacy accounts. Email remains a sign-in alias only for old users.
    const taken = new Set((await tx.user.findMany({ where: { login: { not: null } }, select: { login: true } })).map(row => row.login));
    const legacy = await tx.user.findMany({ where: { login: null }, select: { id: true, email: true }, orderBy: { id: 'asc' } });
    for (const user of legacy) {
      const base = legacyLoginBase(user.email);
      let login = base;
      for (let suffix = 2; taken.has(login); suffix++) login = base.slice(0, 24) + '-' + suffix;
      taken.add(login);
      await tx.user.updateMany({ where: { id: user.id, login: null }, data: { login } });
    }
    if (!owner) return { ownerConfigured: false, migrated: legacy.length };
    // Preserve group IDs, assignments and student history. Only the explicitly configured teacher
    // can administer them. Existing students keep their assignment visibility.
    await tx.group.updateMany({ where: { teacherId: { not: owner.userId } }, data: { teacherId: owner.userId } });
    let primary = await tx.group.findFirst({ where: { teacherId: owner.userId, archivedAt: null }, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
    if (!primary) primary = await tx.group.create({ data: { name: 'Ученики Ilmhona', code: 'INTERNAL-' + randomBytes(16).toString('hex'), teacherId: owner.userId } });
    await tx.user.updateMany({ where: { role: 'STUDENT', groupId: null }, data: { groupId: primary.id, groupCode: null } });
    await tx.user.updateMany({ where: { role: 'STUDENT', groupCode: { not: null } }, data: { groupCode: null } });
    return { ownerConfigured: true, migrated: legacy.length };
  }, { timeout: 180_000 });
}
if (require.main === module) {
  const prisma = new PrismaClient();
  configureSingleTeacher(prisma).then(result => {
    console.log('Account migration:', result.migrated, 'legacy accounts assigned logins.');
    if (!result.ownerConfigured) console.warn('No explicit owner configured. Existing teachers retain their current access.');
  }).catch(error => { console.error('Single-teacher setup failed:', error instanceof Error && !error.code ? error.message : 'Database error.'); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
module.exports = { configureSingleTeacher };
