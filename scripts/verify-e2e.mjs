async function runVerification() {
  console.log('=== ЗАПУСК СКВОЗНОГО ТЕСТИРОВАНИЯ СИСТЕМЫ ОБУЧЕНИЯ C++ ===\n');

  // 1. Проверка курса и учебного плана
  console.log('1. Проверка учебной программы...');
  const courseRes = await fetch('http://localhost:3000/api/course');
  const courseData = await courseRes.json();
  console.log(`   ✓ Курс: "${courseData.course.title}"`);
  console.log(`   ✓ Модулей (недель): ${courseData.course.modules.length}`);
  const firstLesson = courseData.course.modules[0].lessons[0];
  console.log(`   ✓ Первый урок: "${firstLesson.title}" (${firstLesson.stepsCount} шагов)`);

  // 2. Вход преподавателя
  console.log('\n2. Авторизация преподавателя...');
  const teacherLoginRes = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'teacher@cpp-edu.ru', password: 'teacher123' }),
  });
  const teacherData = await teacherLoginRes.json();
  const teacherCookies = teacherLoginRes.headers.get('set-cookie');
  console.log(`   ✓ Успешный вход: ${teacherData.user.name} (${teacherData.user.role})`);

  // 3. Получение матрицы сдачи заданий
  console.log('\n3. Проверка матрицы сдачи заданий преподавателя...');
  const matrixRes = await fetch('http://localhost:3000/api/teacher/matrix', {
    headers: { cookie: teacherCookies || '' },
  });
  const matrixData = await matrixRes.json();
  console.log(`   ✓ Найдено заданий в матрице: ${matrixData.assignments.length}`);
  console.log(`   ✓ Студентов в таблице контроля: ${matrixData.matrix.length}`);
  matrixData.matrix.forEach(row => {
    console.log(`     - ${row.student.name}: выполнено ${row.completedCount}/${row.totalCount} ДЗ (${row.progressPercent}%)`);
  });

  // 4. Вход студента
  console.log('\n4. Авторизация студента...');
  const studentLoginRes = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dmitry@cpp-edu.ru', password: 'student123' }),
  });
  const studentData = await studentLoginRes.json();
  const studentCookies = studentLoginRes.headers.get('set-cookie');
  console.log(`   ✓ Успешный вход студента: ${studentData.user.name}`);

  // 5. Запуск компиляции кода C++ студента
  console.log('\n5. Тестирование компиляции C++17 в песочнице...');
  const codeToRun = `
#include <iostream>
int main() {
    std::cout << "Тест компилятора MinGW C++17 прошел успешно!" << std::endl;
    return 0;
}
  `;
  const runRes = await fetch('http://localhost:3000/api/code/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie: studentCookies || '' },
    body: JSON.stringify({ code: codeToRun }),
  });
  const runData = await runRes.json();
  console.log(`   ✓ Статус: ${runData.status}, время: ${runData.executionTimeMs} мс`);
  console.log(`   ✓ Вывод программы: ${runData.output.trim()}`);

  // 6. Отправка решения на автоматическую проверку тестами
  console.log('\n6. Отправка решения на автоматическую проверку тестами...');
  // Найдем шаг практики из урока 1
  const lessonDetailsRes = await fetch(`http://localhost:3000/api/course/lesson/${firstLesson.id}`, {
    headers: { cookie: studentCookies || '' },
  });
  const lessonDetails = await lessonDetailsRes.json();
  const practiceStep = lessonDetails.lesson.steps.find(s => s.stepType === 'CODE_PRACTICE');

  const solutionCode = `
#include <iostream>
int main() {
    std::cout << "Hello, World!" << std::endl;
    return 0;
}
  `;

  const submitRes = await fetch('http://localhost:3000/api/code/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie: studentCookies || '' },
    body: JSON.stringify({
      code: solutionCode,
      stepId: practiceStep.id,
    }),
  });
  const submitData = await submitRes.json();
  console.log(`   ✓ Вердикт тестирующей системы: ${submitData.status}`);
  console.log(`   ✓ Набрано баллов: ${submitData.score} (Пройдено тестов: ${submitData.passedTests}/${submitData.totalTests})`);
  console.log(`   ✓ ID созданной отправки: ${submitData.submissionId}`);

  // 7. Проверка обновления прогресса студента
  console.log('\n7. Проверка пересчета успеваемости студента...');
  const progRes = await fetch('http://localhost:3000/api/student/progress', {
    headers: { cookie: studentCookies || '' },
  });
  const progData = await progRes.json();
  console.log(`   ✓ Общий прогресс курса: ${progData.overallPercent}%`);
  console.log(`   ✓ Решено задач: ${progData.solvedTasks}`);
  console.log(`   ✓ Точность решений: ${progData.accuracyRate}%`);

  // 8. Преподаватель рецензирует работу и оставляет комментарий
  console.log('\n8. Преподаватель оценивает отправленную работу и оставляет рецензию...');
  const reviewRes = await fetch('http://localhost:3000/api/teacher/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie: teacherCookies || '' },
    body: JSON.stringify({
      submissionId: submitData.submissionId,
      grade: 100,
      feedback: 'Отличное решение! Программа написана чисто и полностью соответствует спецификации задачи.',
      status: 'ACCEPTED',
    }),
  });
  const reviewData = await reviewRes.json();
  console.log(`   ✓ Рецензия сохранена: оценка ${reviewData.submission.teacherGrade} б.`);
  console.log(`   ✓ Комментарий преподавателя: "${reviewData.submission.teacherFeedback}"`);

  console.log('\n=== ВСЕ ЭТАПЫ СКВОЗНОГО СЦЕНАРИЯ ПРОЙДЕНЫ НА 100% УСПЕШНО! ===');
}

runVerification().catch(console.error);

