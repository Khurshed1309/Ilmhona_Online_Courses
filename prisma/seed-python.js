const modules = [
  ['Введение', require('../src/data/python/module-0.json')],
  ['Ввод и вывод данных', require('../src/data/python/module-1.json')],
  ['Условный оператор', require('../src/data/python/module-2.json')],
  ['Типы данных', require('../src/data/python/module-3.json')],
  ['Циклы for и while', require('../src/data/python/module-4.json')],
  ['Строки', require('../src/data/python/module-5.json')],
  ['Списки', require('../src/data/python/module-6.json')],
  ['Функции', require('../src/data/python/module-7.json')],
];

// This step first exists in the independent-practice revision. It is written in
// the same transaction as the other steps, so it marks a completed import.
const independentPracticeMarker = `${modules.at(-1)[1].at(-1).id}-self-study-challenge-03`;

async function seedPython(prisma, { ifMissing = false, startup = false } = {}) {
  const courseData = {
    slug: 'python-lvl-0',
    title: 'Python LVL 0',
    description: 'Python после пары: самостоятельные объяснения, разобранные примеры и новые задачи с автоматической проверкой.',
    level: 'Начальный',
    duration: '37 уроков',
    isPublished: true,
  };

  return prisma.$transaction(async (db) => {
    // Serialize startup and manual imports during rolling deploys.
    await db.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214051)::text`;
    const existingCourse = (ifMissing || startup)
      ? await db.course.findUnique({ where: { slug: courseData.slug }, select: { id: true } })
      : null;
    if (ifMissing && existingCourse) return false;
    if (startup && existingCourse && await db.lessonStep.findFirst({
      where: { id: independentPracticeMarker, orderIndex: { gte: 0 }, lesson: { module: { courseId: existingCourse.id } } },
      select: { id: true },
    })) return false;
    const course = await db.course.upsert({
      where: { slug: courseData.slug },
      create: courseData,
      update: courseData,
    });

    for (const [index, [title, lessons]] of modules.entries()) {
      const moduleId = `python-lvl-0-module-${index}`;
      const moduleData = { courseId: course.id, weekNumber: index + 1, orderIndex: index, title, description: '' };
      await db.module.upsert({
        where: { id: moduleId },
        create: { id: moduleId, ...moduleData },
        update: moduleData,
      });

      for (const [orderIndex, lesson] of lessons.entries()) {
        const lessonData = { moduleId, title: lesson.title, description: '', orderIndex };
        await db.lesson.upsert({
          where: { id: lesson.id },
          create: { id: lesson.id, ...lessonData },
          update: lessonData,
        });

        const steps = lesson.steps.map((step, index) => ({
          id: `${lesson.id}-${step.key}`,
          lessonId: lesson.id,
          orderIndex: index,
          stepType: step.stepType,
          title: step.title,
          content: step.content,
          starterCode: step.starterCode ?? null,
          testCases: step.testCases ? JSON.stringify(step.testCases) : null,
          quizData: step.quizData ? JSON.stringify(step.quizData) : null,
          timeLimitMs: 2500,
        }));
        // Keep historical submissions, XP and teacher assignments attached to the
        // original exercise IDs. New exercises get their own step IDs/drafts.
        const legacyIds = (lesson.archivedPracticeKeys ?? []).map((key) => `${lesson.id}-${key}`);
        if (legacyIds.length) {
          await db.lessonStep.updateMany({
            where: { lessonId: lesson.id, id: { in: legacyIds }, stepType: 'CODE_PRACTICE', orderIndex: { gte: 0 } },
            data: { orderIndex: -1 },
          });
        }

        const existing = new Set((await db.lessonStep.findMany({
          where: { lessonId: lesson.id },
          select: { id: true },
        })).map(({ id }) => id));
        await db.lessonStep.createMany({ data: steps.filter((step) => !existing.has(step.id)), skipDuplicates: true });
        for (const { id, ...data } of steps.filter((step) => existing.has(step.id))) {
          await db.lessonStep.update({ where: { id }, data });
        }
      }
    }

    if ((!startup && !ifMissing) || existingCourse) {
      // Refresh current progress counts in one statement, without revoking a
      // recorded lesson completion or deleting any previously submitted code.
      await db.$executeRaw`
        WITH active AS (
          SELECT s."lessonId", COUNT(*)::int AS total
          FROM "LessonStep" s
          JOIN "Lesson" l ON l.id = s."lessonId"
          JOIN "Module" m ON m.id = l."moduleId"
          WHERE m."courseId" = ${course.id} AND s."orderIndex" >= 0
          GROUP BY s."lessonId"
        ), completions AS (
          SELECT s."lessonId", sp."studentId", COUNT(*)::int AS completed
          FROM "StepProgress" sp
          JOIN "LessonStep" s ON s.id = sp."stepId"
          JOIN active a ON a."lessonId" = s."lessonId"
          WHERE sp."isCompleted" AND s."orderIndex" >= 0
          GROUP BY s."lessonId", sp."studentId"
        ), snapshot AS (
          SELECT lp.id, a.total, COALESCE(c.completed, 0) AS completed
          FROM "LessonProgress" lp
          JOIN active a ON a."lessonId" = lp."lessonId"
          LEFT JOIN completions c ON c."studentId" = lp."studentId" AND c."lessonId" = lp."lessonId"
        )
        UPDATE "LessonProgress" lp
        SET "totalSteps" = snapshot.total,
            "completedSteps" = snapshot.completed,
            percent = ROUND(100.0 * snapshot.completed / snapshot.total)::int,
            "isCompleted" = lp."isCompleted" OR snapshot.completed = snapshot.total,
            "completedAt" = CASE WHEN snapshot.completed = snapshot.total THEN COALESCE(lp."completedAt", NOW()) ELSE lp."completedAt" END
        FROM snapshot WHERE lp.id = snapshot.id
      `;
    }

    return true;
  }, { timeout: 180_000 });
}

module.exports = { seedPython };

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  seedPython(prisma, { ifMissing: process.argv.includes('--if-missing'), startup: process.argv.includes('--startup') })
    .then((imported) => {
      if (imported) console.log('Курс Python LVL 0 загружен');
    })
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
