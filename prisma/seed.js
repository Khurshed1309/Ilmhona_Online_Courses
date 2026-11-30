const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const path = require('path');
const { randomBytes } = require('node:crypto');
const { assertRenderPreviewDatabase } = require('../scripts/render-preview-database.cjs');
const { assertNorthflankPreviewDatabase } = require('../scripts/northflank-preview-database.cjs');
const curriculum = require('../src/data/curriculum-compiled.json');

const { seedPython } = require('./seed-python');
const prisma = new PrismaClient();

const northflankPreview = process.argv.includes('--northflank-preview');
const preview = northflankPreview || process.argv.includes('--render-preview');

function assertLocalDatabase() {
  const rawDatabase = process.env.DATABASE_URL;
  const database = rawDatabase ? new URL(rawDatabase) : null;
  if (process.env.NODE_ENV === 'production' ||
      !database || !['localhost', '127.0.0.1', '[::1]', 'db', 'postgres'].includes(database.hostname)) {
    throw new Error('Общий демонстрационный seed разрешён только для локальной учебной базы.');
  }
}

async function seedDemo(prisma) {
  console.log('--- Инициализация образовательной платформы Ilmhona ---');
  console.log(`Загружено ${curriculum.length} уроков из учебной программы.`);

  if (!preview) {
    // Очистка таблиц
    await prisma.feedback.deleteMany();
    await prisma.submission.deleteMany();
    await prisma.stepProgress.deleteMany();
    await prisma.lessonProgress.deleteMany();
    await prisma.userAchievement.deleteMany();
    await prisma.achievement.deleteMany();
    await prisma.assignment.deleteMany();
    await prisma.lessonStep.deleteMany();
    await prisma.lesson.deleteMany();
    await prisma.module.deleteMany();
    await prisma.course.deleteMany();
    await prisma.platformOwner.deleteMany();
    await prisma.user.deleteMany();
    await prisma.group.deleteMany();
  }

  const salt = await bcrypt.genSalt(10);
  const teacherPassword = await bcrypt.hash(preview ? randomBytes(32).toString('hex') : 'teacher123', salt);
  const studentPassword = await bcrypt.hash(preview ? randomBytes(32).toString('hex') : 'student123', salt);

  // 1. Преподаватель Ilmhona
  const teacher = await prisma.user.create({
    data: {
      email: 'teacher@cpp-edu.ru',
      name: 'Алексей Смирнов',
      passwordHash: teacherPassword,
      role: 'TEACHER',
      bio: 'Ведущий преподаватель центра Ilmhona, автор курса «C++ для начинающих».',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    },
  });

  // 2. Учебная группа
  const group = await prisma.group.create({
    data: {
      name: 'Ilmhona C++ Поток 2026',
      code: 'CPP2026',
      description: 'Основная группа курса «C++ для начинающих» образовательного центра Ilmhona.',
      teacherId: teacher.id,
    },
  });

  // 3. Студенты
  const student1 = await prisma.user.create({
    data: {
      email: 'dmitry@cpp-edu.ru',
      name: 'Дмитрий Иванов',
      passwordHash: studentPassword,
      role: 'STUDENT',
      groupId: group.id,
      groupCode: 'CPP2026',
      bio: 'Студент образовательного центра Ilmhona.',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80',
    },
  });

  const student2 = await prisma.user.create({
    data: {
      email: 'elena@cpp-edu.ru',
      name: 'Елена Васильева',
      passwordHash: studentPassword,
      role: 'STUDENT',
      groupId: group.id,
      groupCode: 'CPP2026',
      bio: 'Студентка Ilmhona, изучаю C++ с нуля.',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80',
    },
  });

  const student3 = await prisma.user.create({
    data: {
      email: 'maxim@cpp-edu.ru',
      name: 'Максим Петров',
      passwordHash: studentPassword,
      role: 'STUDENT',
      groupId: group.id,
      groupCode: 'CPP2026',
      bio: 'Студент Ilmhona.',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    },
  });

  const student4 = await prisma.user.create({
    data: {
      email: 'anna@cpp-edu.ru',
      name: 'Анна Смирнова',
      passwordHash: studentPassword,
      role: 'STUDENT',
      groupId: group.id,
      groupCode: 'CPP2026',
      bio: 'Студентка Ilmhona.',
      avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    },
  });

  // 4. Курс
  const course = await prisma.course.create({
    data: {
      title: 'C++ для начинающих',
      slug: 'cpp-for-beginners',
      description: 'Интерактивная платформа для самостоятельного изучения C++ от образовательного центра Ilmhona. 8 недель, 24 интерактивные темы, пошаговые этапы теории, практические задачи с компилятором в браузере и контрольные тесты.',
      level: 'С нуля (начинающий)',
      duration: '8 недель (24 темы)',
      isPublished: false,
    },
  });

  // 5. 8 Модулей
  const modulesDef = [
    { weekNumber: 1, title: 'Модуль 1. Введение в программирование и C++', desc: 'Основы алгоритмов, архитектура компьютера, компилятор, первая программа, cout и cin.' },
    { weekNumber: 2, title: 'Модуль 2. Переменные, типы данных и ввод-вывод', desc: 'int, double, char, bool, string, арифметические операции, деление и остаток.' },
    { weekNumber: 3, title: 'Модуль 3. Управляющие конструкции и ветвления', desc: 'Операторы сравнения, логические связки &&, ||, !, конструкция if-else, switch-case.' },
    { weekNumber: 4, title: 'Модуль 4. Циклы и итерации', desc: 'Циклы for, while, do-while, операторы break и continue, вложенные циклы и паттерны.' },
    { weekNumber: 5, title: 'Модуль 5. Функции и декомпозиция кода', desc: 'Объявление и вызов функций, параметры по значению и ссылке, возврат значений, видимость.' },
    { weekNumber: 6, title: 'Модуль 6. Одномерные массивы и базовые алгоритмы', desc: 'Статические массивы, перебор, подсчет суммы, поиск минимума/максимума, сортировка.' },
    { weekNumber: 7, title: 'Модуль 7. Строки std::string и символьная арифметика', desc: 'Методы substr, find, replace, cctype, палиндромы, базовые шифры и токенизация.' },
    { weekNumber: 8, title: 'Модуль 8. Финальный проект и архитектура программ', desc: 'Архитектура консольных приложений, проект GradeMaster, обработка краевых случаев.' },
  ];

  const createdModules = [];
  for (let i = 0; i < modulesDef.length; i++) {
    const m = modulesDef[i];
    const created = await prisma.module.create({
      data: {
        courseId: course.id,
        weekNumber: m.weekNumber,
        title: m.title,
        description: m.desc,
        orderIndex: i + 1,
      },
    });
    createdModules.push(created);
  }

  // 6. Создание уроков с множеством последовательных этапов (12-15 этапов на урок)
  const createdLessons = [];
  let totalStepsCount = 0;

  for (let i = 0; i < curriculum.length; i++) {
    const lessonData = curriculum[i];
    const mod = createdModules[lessonData.weekIndex];

    const cleanTitle = lessonData.title.replace(/^Урок \d+\.\s*/, '');
    const lesson = await prisma.lesson.create({
      data: {
        moduleId: mod.id,
        title: `Урок ${lessonData.lessonNum}. ${cleanTitle}`,
        description: lessonData.shortDesc,
        orderIndex: lessonData.lessonNum,
        estimatedMinutes: lessonData.estimatedMinutes || 90,
      },
    });
    createdLessons.push(lesson);

    let stepOrder = 1;

    // --- ЭТАП 1: 🎯 Подробная теория темы ---
    let theoryMarkdown = `### 🎯 Цели и ключевые ориентиры занятия\n\n`;
    if (lessonData.goals?.whatLearn?.length) {
      theoryMarkdown += `**Что вы узнаете:**\n`;
      lessonData.goals.whatLearn.forEach(g => { theoryMarkdown += `- ${g}\n`; });
      theoryMarkdown += `\n`;
    }
    if (lessonData.goals?.skills?.length) {
      theoryMarkdown += `**Практические навыки:**\n`;
      lessonData.goals.skills.forEach(s => { theoryMarkdown += `- ${s}\n`; });
      theoryMarkdown += `\n`;
    }
    if (lessonData.goals?.competencies?.length) {
      theoryMarkdown += `**Формируемые компетенции:**\n`;
      lessonData.goals.competencies.forEach(c => { theoryMarkdown += `- ${c}\n`; });
      theoryMarkdown += `\n`;
    }

    theoryMarkdown += `---\n\n### 📖 Подробное теоретическое объяснение\n\n`;
    if (lessonData.theorySections?.length) {
      lessonData.theorySections.forEach(sec => {
        theoryMarkdown += `#### ${sec.title}\n\n${sec.content}\n\n`;
      });
    }

    if (lessonData.beginnerMistakes?.length) {
      theoryMarkdown += `---\n\n### ⚠️ Типичные ошибки новичков\n\n`;
      lessonData.beginnerMistakes.forEach((m, mIdx) => {
        theoryMarkdown += `#### Ошибка ${mIdx + 1}: ${m.title}\n\n`;
        theoryMarkdown += `**❌ Неправильно:**\n\`\`\`cpp\n${m.badCode}\n\`\`\`\n\n`;
        theoryMarkdown += `**✅ Правильно:**\n\`\`\`cpp\n${m.goodCode}\n\`\`\`\n\n`;
        theoryMarkdown += `> **Почему так происходит:** ${m.explanation}\n\n`;
      });
    }

    if (lessonData.teacherTips?.length) {
      theoryMarkdown += `---\n\n### 💡 Советы преподавателя Ilmhona\n\n`;
      lessonData.teacherTips.forEach(tip => {
        theoryMarkdown += `> 💡 ${tip}\n\n`;
      });
    }

    await prisma.lessonStep.create({
      data: {
        lessonId: lesson.id,
        title: `📖 1. Теория: ${cleanTitle}`,
        content: theoryMarkdown,
        stepType: 'THEORY',
        orderIndex: stepOrder++,
        maxScore: 10,
      },
    });
    totalStepsCount++;

    // --- ЭТАП 2: 💡 Разбор примера 1 ---
    const ex1 = lessonData.examples?.[0];
    if (ex1) {
      let ex1Markdown = `### ${ex1.title}\n\n`;
      if (ex1.description) ex1Markdown += `*${ex1.description}*\n\n`;
      ex1Markdown += `\`\`\`cpp\n${ex1.code}\n\`\`\`\n\n`;

      if (ex1.explanationLines?.length) {
        ex1Markdown += `**Построчный разбор логики:**\n\n| Строка кода | Назначение и работа |\n| :--- | :--- |\n`;
        ex1.explanationLines.forEach(row => {
          ex1Markdown += `| \`${row.line.replace(/\|/g, '\\|')}\` | ${row.explanation.replace(/\|/g, '\\|')} |\n`;
        });
        ex1Markdown += `\n`;
      }

      ex1Markdown += `**Результат вывода программы:**\n\`\`\`text\n${ex1.output}\n\`\`\`\n\n`;
      ex1Markdown += `> ℹ️ **Почему это работает:** ${ex1.whyItWorks}\n\n`;

      await prisma.lessonStep.create({
        data: {
          lessonId: lesson.id,
          title: `💡 2. Пример 1: ${ex1.title.replace(/^Пример \d+[:.]\s*/, '')}`,
          content: ex1Markdown,
          stepType: 'THEORY',
          orderIndex: stepOrder++,
          maxScore: 10,
        },
      });
      totalStepsCount++;
    }

    // --- ЭТАП 3: 💡 Разбор примера 2 (+ дополнительные примеры) ---
    const remainingExamples = (lessonData.examples || []).slice(1);
    if (remainingExamples.length > 0) {
      let exMoreMarkdown = `### 💡 Дополнительные примеры программ\n\n`;
      exMoreMarkdown += `Изучите работу следующих практических примеров перед переходом к самостоятельному написанию кода.\n\n`;

      remainingExamples.forEach((ex, idx) => {
        exMoreMarkdown += `---\n\n### Пример ${idx + 2}. ${ex.title.replace(/^Пример \d+[:.]\s*/, '')}\n\n`;
        if (ex.description) exMoreMarkdown += `*${ex.description}*\n\n`;
        exMoreMarkdown += `\`\`\`cpp\n${ex.code}\n\`\`\`\n\n`;

        if (ex.explanationLines?.length) {
          exMoreMarkdown += `**Построчный разбор:**\n\n| Строка | Пояснение |\n| :--- | :--- |\n`;
          ex.explanationLines.forEach(row => {
            exMoreMarkdown += `| \`${row.line.replace(/\|/g, '\\|')}\` | ${row.explanation.replace(/\|/g, '\\|')} |\n`;
          });
          exMoreMarkdown += `\n`;
        }

        exMoreMarkdown += `**Ожидаемый вывод:**\n\`\`\`text\n${ex.output}\n\`\`\`\n\n`;
        exMoreMarkdown += `> ℹ️ **Разбор работы:** ${ex.whyItWorks}\n\n`;
      });

      await prisma.lessonStep.create({
        data: {
          lessonId: lesson.id,
          title: `💡 3. Примеры 2–${lessonData.examples.length}: Разбор кода`,
          content: exMoreMarkdown,
          stepType: 'THEORY',
          orderIndex: stepOrder++,
          maxScore: 10,
        },
      });
      totalStepsCount++;
    }

    // --- ЭТАПЫ 4..N: 💻 Отдельные практические задачи (8 основных) ---
    const tasks = lessonData.practiceTasks || [];
    for (let tIdx = 0; tIdx < tasks.length; tIdx++) {
      const task = tasks[tIdx];
      const diffBadge = task.difficulty === 'EASY' ? '🟢 Лёгкий уровень' : task.difficulty === 'MEDIUM' ? '🟡 Средний уровень' : '🔴 Повышенная сложность';

      let taskContent = `> **Сложность:** ${diffBadge}\n\n`;
      taskContent += `#### Условие задачи\n${task.description}\n\n`;
      taskContent += `#### Формат входных данных\n${task.inputFormat || 'Входные данные отсутствуют.'}\n\n`;
      taskContent += `#### Формат выходных данных\n${task.outputFormat}\n\n`;

      if (task.sampleCases?.length) {
        taskContent += `#### Примеры работы программы\n\n| Входные данные | Ожидаемый вывод |\n| :--- | :--- |\n`;
        task.sampleCases.forEach(sc => {
          taskContent += `| \`${sc.input || '(пусто)'}\` | \`${sc.output}\` |\n`;
        });
        taskContent += `\n`;
      }

      await prisma.lessonStep.create({
        data: {
          lessonId: lesson.id,
          title: `💻 Задача ${tIdx + 1}: ${task.title.replace(/^Задача \d+(\.\d+)?:?\s*/, '')}`,
          content: taskContent,
          stepType: 'CODE_PRACTICE',
          orderIndex: stepOrder++,
          starterCode: task.starterCode || '#include <iostream>\n\nint main() {\n    // Ваше решение задачи\n    return 0;\n}',
          testCases: JSON.stringify(task.testCases || []),
          maxScore: 10,
        },
      });
      totalStepsCount++;
    }

    // --- ЭТАПЫ: 💻 Задачи самостоятельного практикума (перенесенные из домашних заданий) ---
    const hwTasks = lessonData.homework || [];
    for (let hIdx = 0; hIdx < hwTasks.length; hIdx++) {
      const hw = hwTasks[hIdx];
      const taskNum = tasks.length + hIdx + 1;

      let hwContent = `> **Категория:** Закрепление материала (${hw.difficulty || 'Самостоятельно'})\n\n`;
      hwContent += `#### Постановка задачи\n${hw.description}\n\n`;
      hwContent += `#### Формат входных данных\n${hw.inputFormat || 'Входные данные отсутствуют.'}\n\n`;
      hwContent += `#### Формат выходных данных\n${hw.outputFormat}\n\n`;

      if (hw.sample) {
        hwContent += `#### Пример работы программы\n\`\`\`text\n${hw.sample}\n\`\`\`\n\n`;
      }

      // Создаем базовые тест-кейсы из примера
      const testCases = [
        {
          input: hw.inputFormat === 'Нет ввода.' || !hw.inputFormat ? '' : '',
          expectedOutput: hw.sample ? hw.sample.trim() : 'OK',
          isHidden: false,
          description: 'Тест из условия',
        }
      ];

      await prisma.lessonStep.create({
        data: {
          lessonId: lesson.id,
          title: `💻 Задача ${taskNum} (Закрепление): ${hw.title.replace(/^ДЗ \d+\.\d+:\s*/, '')}`,
          content: hwContent,
          stepType: 'CODE_PRACTICE',
          orderIndex: stepOrder++,
          starterCode: '#include <iostream>\n\nint main() {\n    // Напишите решение на C++\n    return 0;\n}',
          testCases: JSON.stringify(testCases),
          maxScore: 10,
        },
      });
      totalStepsCount++;
    }

    // --- ЭТАП: ❓ Контрольное тестирование ---
    const quizFormatted = (lessonData.quiz || []).map(q => ({
      question: q.question,
      options: q.options,
      correctAnswer: q.correctIndex,
      explanation: q.explanation,
    }));

    await prisma.lessonStep.create({
      data: {
        lessonId: lesson.id,
        title: `❓ Контрольный тест темы (${quizFormatted.length} вопросов)`,
        content: `Пройдите проверочный тест по изученным материалам темы. Внимательно читайте варианты ответов! После ответа вам будут доступны развернутые пояснения.`,
        stepType: 'QUIZ',
        orderIndex: stepOrder++,
        quizData: JSON.stringify(quizFormatted),
        maxScore: 20,
      },
    });
    totalStepsCount++;

    // --- ЭТАП: 🏁 Итоги темы и чек-лист навыков ---
    let summaryMarkdown = `### 🏁 Итоги темы «${cleanTitle}»\n\n`;
    if (lessonData.summary?.takeaways?.length) {
      summaryMarkdown += `#### Ключевые выводы урока\n`;
      lessonData.summary.takeaways.forEach(tw => { summaryMarkdown += `- ${tw}\n`; });
      summaryMarkdown += `\n`;
    }

    if (lessonData.summary?.keyConstructs?.length) {
      summaryMarkdown += `#### Справочник изученных синтаксических конструкций C++\n\n| Конструкция | Синтаксис | Назначение |\n| :--- | :--- | :--- |\n`;
      lessonData.summary.keyConstructs.forEach(kc => {
        summaryMarkdown += `| \`${kc.construct.replace(/\|/g, '\\|')}\` | \`${kc.syntax.replace(/\|/g, '\\|')}\` | ${kc.description.replace(/\|/g, '\\|')} |\n`;
      });
      summaryMarkdown += `\n`;
    }

    if (lessonData.summary?.skillsChecklist?.length) {
      summaryMarkdown += `#### Чек-лист освоенных навыков\n`;
      lessonData.summary.skillsChecklist.forEach(sk => { summaryMarkdown += `- [x] ${sk}\n`; });
      summaryMarkdown += `\n`;
    }

    summaryMarkdown += `> 🎉 **Поздравляем с завершением темы!** Вы успешно разобрали теорию, примеры программ и решили практические задания. Переходите к следующему уроку в оглавлении курса.`;

    await prisma.lessonStep.create({
      data: {
        lessonId: lesson.id,
        title: `🏁 Итоги темы и чек-лист навыков`,
        content: summaryMarkdown,
        stepType: 'THEORY',
        orderIndex: stepOrder++,
        maxScore: 10,
      },
    });
    totalStepsCount++;
  }

  // 7. Достижения (Achievements)
  const achList = [
    { code: 'FIRST_CODE', title: 'Первый код C++', description: 'Успешно скомпилирована первая программа в Ilmhona.', icon: '🚀', pointsReward: 10 },
    { code: 'VARS_MASTER', title: 'Знаток переменных', description: 'Освоены фундаментальные типы данных C++.', icon: '📦', pointsReward: 20 },
    { code: 'IF_MASTER', title: 'Повелитель ветвлений', description: 'Решены все задачи на условия и логику.', icon: '🔀', pointsReward: 30 },
    { code: 'LOOP_MASTER', title: 'Мастер циклов', description: 'Написано более 50 циклических алгоритмов.', icon: '🔄', pointsReward: 40 },
    { code: 'FUNC_ARCHITECT', title: 'Архитектор функций', description: 'Освоено разбиение кода на чистые функции.', icon: '🧩', pointsReward: 50 },
    { code: 'ARRAY_LORD', title: 'Властелин массивов', description: 'Реализованы поиск и сортировка массивов.', icon: '📊', pointsReward: 60 },
    { code: 'STRING_EXPERT', title: 'Строковый аналитик', description: 'Решены сложные текстовые алгоритмы.', icon: '🔤', pointsReward: 70 },
    { code: 'GRADUATE_LVL0', title: 'Выпускник Ilmhona C++ LVL 0', description: 'Успешно защищен финальный проект GradeMaster.', icon: '🎓', pointsReward: 100 },
  ];

  for (const a of achList) {
    await prisma.achievement.create({ data: a });
  }

  // 8. Создание начального прогресса для демонстрационного студента (Дмитрий Иванов)
  // Отметим прохождение первых 4 шагов первого урока
  const firstLessonSteps = await prisma.lessonStep.findMany({
    where: { lessonId: createdLessons[0].id },
    orderBy: { orderIndex: 'asc' },
  });

  const stepsToComplete = firstLessonSteps.slice(0, 4);
  for (const st of stepsToComplete) {
    await prisma.stepProgress.create({
      data: {
        studentId: student1.id,
        stepId: st.id,
        isCompleted: true,
        score: st.maxScore,
        lastCode: st.stepType === 'CODE_PRACTICE' ? '#include <iostream>\nint main() { std::cout << "Hello, Ilmhona!" << std::endl; return 0; }' : null,
        completedAt: new Date(),
      },
    });

    if (st.stepType === 'CODE_PRACTICE') {
      await prisma.submission.create({
        data: {
          studentId: student1.id,
          stepId: st.id,
          code: '#include <iostream>\nint main() { std::cout << "Hello, Ilmhona!" << std::endl; return 0; }',
          status: 'ACCEPTED',
          score: st.maxScore,
          executionTimeMs: 145,
          compilerOutput: '',
        },
      });
    }
  }

  const dmitryTotalSteps = firstLessonSteps.length;
  const dmitryCompletedSteps = stepsToComplete.length;
  const dmitryPercent = Math.round((dmitryCompletedSteps / dmitryTotalSteps) * 100);

  await prisma.lessonProgress.create({
    data: {
      studentId: student1.id,
      lessonId: createdLessons[0].id,
      isCompleted: false,
      completedSteps: dmitryCompletedSteps,
      totalSteps: dmitryTotalSteps,
      percent: dmitryPercent,
    },
  });

  console.log(`--- Готово! Успешно создано: 8 модулей, ${createdLessons.length} уроков, ${totalStepsCount} интерактивных этапов (в среднем ${Math.round(totalStepsCount / createdLessons.length)} этапов на урок)! ---`);
}

async function main() {
  if (!preview) {
    assertLocalDatabase();
    await seedDemo(prisma);
    await seedPython(prisma);
    return;
  }

  if (northflankPreview) assertNorthflankPreviewDatabase();
  else assertRenderPreviewDatabase();
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214052)::text`;
    if (await tx.course.findUnique({ where: { slug: 'cpp-for-beginners' } })) return;
    if (await tx.course.count() || await tx.user.count()) {
      throw new Error('The dedicated preview database is not empty.');
    }
    await seedDemo(tx);
  }, { timeout: 180_000 });
}

main()
  .catch((e) => {
    console.error('Ошибка сидирования:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
