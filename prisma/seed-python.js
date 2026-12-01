const { modules, legacyModules, lessonCount } = require('../src/data/python-course');

const slug = 'python-lvl-0';
const archiveSlug = 'python-lvl-0-revision-archive';
const archiveModuleId = 'python-lvl-0-revision-archive-module';
const currentMarker = modules[0].lessons[0].id + '-il26-theory-1';
const legacyMarker = legacyModules.at(-1).lessons.at(-1).id + '-self-study-challenge-03';
const oldLessons = new Set(legacyModules.flatMap(module => module.lessons.map(lesson => lesson.id)));
const additionalLessons = modules.flatMap(module => module.lessons.map(lesson => lesson.id)).filter(id => !oldLessons.has(id));

async function seedPython(prisma, {
  ifMissing = false, startup = false, legacy = process.env.PYTHON_CURRICULUM === 'legacy',
} = {}) {
  // Make publication an explicit deployment choice. Ordinary startup never swaps course IDs.
  const config = process.env.PYTHON_CURRICULUM;
  if (config === 'stepik' || config === 'ilmhona') {
    const { seedStepik } = require('./seed-stepik');
    if (config === 'stepik') return seedStepik(prisma, { activate: true });
    await seedStepik(prisma, { rollback: true });
  }
  const revision = legacy ? legacyModules : modules;
  const courseData = {
    slug,
    title: 'Python LVL 0',
    description: legacy
      ? 'Python после пары: самостоятельные объяснения, разобранные примеры и новые задачи с автоматической проверкой.'
      : 'Python с нуля: объяснения, практика с автопроверкой, домашние задания и мини-проекты Ilmhona.',
    level: 'Начальный',
    duration: legacy ? '37 уроков' : lessonCount + ' урока',
    isPublished: true,
  };

  return prisma.$transaction(async db => {
    await db.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214051)::text`;
    const existingCourse = await db.course.findUnique({ where: { slug }, select: { id: true } });
    if (existingCourse?.id === 'stepik-58852-course' || (ifMissing && existingCourse)) return false;
    const marker = legacy ? legacyMarker : currentMarker;
    if (startup && existingCourse && await db.lessonStep.findFirst({
      where: { id: marker, orderIndex: { gte: 0 }, lesson: { module: { courseId: existingCourse.id } } },
      select: { id: true },
    })) return false;
    const course = await db.course.upsert({ where: { slug }, create: courseData, update: courseData });

    // The archive is needed only on rollback. The old version stays in its original rows.
    if (legacy && await db.lesson.count({ where: { id: { in: additionalLessons } } })) {
      const archive = await db.course.upsert({
        where: { slug: archiveSlug },
        create: { slug: archiveSlug, title: 'Архив редакции Python', description: '', isPublished: false },
        update: { isPublished: false },
      });
      await db.module.upsert({
        where: { id: archiveModuleId },
        create: { id: archiveModuleId, courseId: archive.id, title: 'Новые уроки', description: '', weekNumber: 1, orderIndex: 0 },
        update: {},
      });
      await db.module.updateMany({ where: { id: 'python-lvl-0-module-8' }, data: { courseId: archive.id } });
      await db.lesson.updateMany({ where: { id: { in: additionalLessons } }, data: { moduleId: archiveModuleId } });
    }

    for (const [index, module] of revision.entries()) {
      const moduleId = `python-lvl-0-module-${index}`;
      const moduleData = { courseId: course.id, weekNumber: index + 1, orderIndex: index, title: module.title, description: '' };
      await db.module.upsert({ where: { id: moduleId }, create: { id: moduleId, ...moduleData }, update: moduleData });

      for (const [orderIndex, lesson] of module.lessons.entries()) {
        const lessonData = {
          moduleId, title: lesson.title, description: lesson.description ?? '', orderIndex,
          ...(legacy ? {} : { estimatedMinutes: index === 8 ? 60 : 45 }),
        };
        if (legacy) lessonData.estimatedMinutes = 30;
        await db.lesson.upsert({ where: { id: lesson.id }, create: { id: lesson.id, ...lessonData }, update: lessonData });

        const steps = lesson.steps.map((step, position) => ({
          id: `${lesson.id}-${step.key}`,
          lessonId: lesson.id,
          orderIndex: position,
          stepType: step.stepType,
          title: step.title,
          content: step.content,
          starterCode: step.starterCode ?? null,
          solutionCode: step.solutionCode ?? null,
          testCases: step.testCases ? JSON.stringify(step.testCases) : null,
          quizData: step.quizData ? JSON.stringify(step.quizData) : null,
          maxScore: step.maxScore ?? 10,
          timeLimitMs: index === 8 ? 3500 : 2500,
        }));

        const ids = steps.map(step => step.id);
        await db.lessonStep.updateMany({
          where: { lessonId: lesson.id, orderIndex: { gte: 0 }, id: { notIn: ids } },
          data: { orderIndex: -1 },
        });

        const existing = new Set((await db.lessonStep.findMany({
          where: { id: { in: ids } }, select: { id: true },
        })).map(({ id }) => id));
        const pending = steps.filter(step => !existing.has(step.id));
        if (pending.length) await db.lessonStep.createMany({ data: pending });
        for (const { id, ...data } of steps.filter(step => existing.has(step.id))) {
          if (legacy) {
            // Reactivate rows in their original order and preserve legacy content and solutions from the database.
            await db.lessonStep.update({ where: { id }, data: { orderIndex: data.orderIndex } });
          } else {
            await db.lessonStep.update({ where: { id }, data });
          }
        }
      }
    }

    // Update active counts without deleting recorded attempts, marks, drafts or lesson completions.
    await db.$executeRaw`
      WITH active AS (
        SELECT s."lessonId", COUNT(*)::int AS total
        FROM "LessonStep" s JOIN "Lesson" l ON l.id = s."lessonId"
        JOIN "Module" m ON m.id = l."moduleId"
        WHERE m."courseId" = ${course.id} AND s."orderIndex" >= 0 GROUP BY s."lessonId"
      ), completions AS (
        SELECT s."lessonId", sp."studentId", COUNT(*)::int AS completed
        FROM "StepProgress" sp JOIN "LessonStep" s ON s.id = sp."stepId"
        JOIN active a ON a."lessonId" = s."lessonId"
        WHERE sp."isCompleted" AND s."orderIndex" >= 0 GROUP BY s."lessonId", sp."studentId"
      ), snapshot AS (
        SELECT lp.id, a.total, COALESCE(c.completed, 0) AS completed
        FROM "LessonProgress" lp JOIN active a ON a."lessonId" = lp."lessonId"
        LEFT JOIN completions c ON c."studentId" = lp."studentId" AND c."lessonId" = lp."lessonId"
      )
      UPDATE "LessonProgress" lp
      SET "totalSteps" = snapshot.total, "completedSteps" = snapshot.completed,
          percent = ROUND(100.0 * snapshot.completed / snapshot.total)::int,
          "isCompleted" = lp."isCompleted" OR snapshot.completed = snapshot.total,
          "completedAt" = CASE WHEN snapshot.completed = snapshot.total THEN COALESCE(lp."completedAt", NOW()) ELSE lp."completedAt" END
      FROM snapshot WHERE lp.id = snapshot.id
    `;

    return true;
  }, { timeout: 180_000 });
}

module.exports = { seedPython };

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  const args = process.argv.slice(2);
  seedPython(prisma, {
    ifMissing: args.includes('--if-missing'),
    startup: args.includes('--startup'),
    legacy: args.includes('--rollback') || process.env.PYTHON_CURRICULUM === 'legacy',
  })
    .then(imported => { if (imported) console.log('Курс Python LVL 0 загружен'); })
    .catch(error => { console.error(error); process.exitCode = 1; })
    .finally(() => prisma.$disconnect());
}
