const { PrismaClient } = require('@prisma/client');
const { assertRenderPreviewDatabase } = require('./render-preview-database.cjs');

const accounts = require('./render-preview-review-accounts.json');

async function seedPreviewReviewAccounts(prisma) {
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214052)::text`;
    const [teacher, student] = accounts;
    const teacherRecord = await tx.user.upsert({
      where: { id: teacher.id },
      create: teacher,
      update: {},
      select: { id: true, role: true },
    });
    if (teacherRecord.role !== 'TEACHER') throw new Error('Unexpected role for the preview teacher.');
    const group = await tx.group.upsert({
      where: { code: 'pr10-review-9F4ZQ' },
      create: { code: 'pr10-review-9F4ZQ', name: 'Тестовая группа PR №10', teacherId: teacherRecord.id },
      update: {},
      select: { id: true, teacherId: true },
    });
    if (group.teacherId !== teacher.id) throw new Error('Unexpected owner for the preview group.');
    const learner = await tx.user.upsert({
      where: { id: student.id },
      create: { ...student, groupId: group.id },
      update: {},
      select: { role: true, groupId: true },
    });
    if (learner.role !== 'STUDENT' || learner.groupId !== group.id) throw new Error('Unexpected preview student account.');
  });
}

if (require.main === module) {
  assertRenderPreviewDatabase();
  const db = new PrismaClient();
  seedPreviewReviewAccounts(db)
    .then(() => console.log('PR 10 review accounts are ready.'))
    .catch(error => { console.error(error.message); process.exitCode = 1; })
    .finally(() => db.$disconnect());
}

module.exports = { seedPreviewReviewAccounts };
