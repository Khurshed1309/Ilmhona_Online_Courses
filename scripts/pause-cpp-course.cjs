// Pause publication only. Keep the course, assignments, submissions and progress.
async function pauseCppCourse(prisma) {
  return prisma.course.updateMany({
    where: { slug: 'cpp-for-beginners', isPublished: true },
    data: { isPublished: false },
  });
}

module.exports = { pauseCppCourse };

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  pauseCppCourse(prisma)
    .then(({ count }) => console.log(`C++ publication paused; updated ${count} course(s).`))
    .catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
