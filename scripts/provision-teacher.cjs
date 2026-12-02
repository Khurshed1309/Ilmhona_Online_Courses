const { randomBytes } = require('node:crypto');
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');
const { normalizeLogin, validPassword } = require('../src/lib/account-login.cjs');

async function provisionTeacher(prisma, login, password) {
  if (!login || normalizeLogin(login) !== login || !validPassword(password, 12)) {
    throw new Error('Set a valid lowercase teacher login and a password of at least 12 characters and at most 72 UTF-8 bytes.');
  }

  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214053)::text`;
    const owner = await tx.platformOwner.findUnique({ where: { id: 'owner' }, select: { id: true } });
    if (owner) throw new Error('A platform owner is already configured.');

    const existing = await tx.user.findUnique({ where: { login }, select: { passwordHash: true, role: true, isBlocked: true } });
    if (existing) {
      if (existing.role === 'TEACHER' && !existing.isBlocked && await bcrypt.compare(password, existing.passwordHash)) {
        return 'already provisioned';
      }
      throw new Error('The login is already in use. Existing accounts are preserved.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await tx.user.create({
      data: {
        login,
        name: 'Преподаватель',
        role: 'TEACHER',
        passwordHash,
        taughtGroups: { create: { name: 'Моя группа', code: 'GRP-' + randomBytes(12).toString('hex').toUpperCase() } },
      },
    });
    return 'created';
  });
}

if (require.main === module) {
  const prisma = new PrismaClient();
  provisionTeacher(prisma, process.env.ILMHONA_NEW_TEACHER_LOGIN, process.env.ILMHONA_NEW_TEACHER_PASSWORD)
    .then(result => console.log('Teacher provisioning:', result))
    .catch(error => {
      const message = error.constructor === Error ? error.message : 'Database operation failed.';
      console.error('Teacher provisioning:', message);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}

module.exports = { provisionTeacher };
