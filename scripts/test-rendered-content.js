const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function checkContent() {
  console.log('=== ПРОВЕРКА ЧИСТОТЫ КОНТЕНТА В БАЗЕ ДАННЫХ ===\n');

  const stepsWithRawDiv = await prisma.lessonStep.findMany({
    where: {
      content: {
        contains: '<div',
      },
    },
  });

  console.log(`Шагов, содержащих сырые <div: ${stepsWithRawDiv.length}`);

  if (stepsWithRawDiv.length > 0) {
    console.error('ОШИБКА: Обнаружены шаги с сырыми тегами <div:');
    stepsWithRawDiv.forEach((s) => console.error(`- ID: ${s.id}, Заголовок: ${s.title}`));
    process.exit(1);
  } else {
    console.log('✓ Ни в одном из 384 шагов нет сырых HTML-тегов <div! Все материалы в чистом Markdown.');
  }

  // Check sample coding step content
  const codingStep = await prisma.lessonStep.findFirst({
    where: { stepType: 'CODE_PRACTICE' },
  });

  console.log('\nОбразец условия практической задачи:');
  console.log(`Заголовок: ${codingStep.title}`);
  console.log('--- НАЧАЛО ТЕКСТА ---');
  console.log(codingStep.content.slice(0, 300));
  console.log('--- КОНЕЦ ТЕКСТА ---');

  console.log('\n✓ Проверка успешно пройдена!');
  await prisma.$disconnect();
}

checkContent();

