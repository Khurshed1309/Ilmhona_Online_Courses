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

async function seedPython(prisma) {
  const courseData = {
    slug: 'python-lvl-0',
    title: 'Python LVL 0',
    description: 'Практика по вводному курсу Python. Повторите тему занятия и проверьте решения на тестах.',
    level: 'Начальный',
    duration: '37 уроков',
    isPublished: true,
  };

  await prisma.$transaction(async (db) => {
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
  }, { timeout: 180_000 });
}

module.exports = { seedPython };

if (require.main === module) {
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  seedPython(prisma)
    .then(() => console.log('Курс Python LVL 0 загружен'))
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
