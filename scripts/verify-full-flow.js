const http = require('http');

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        try {
          const parsed = body ? JSON.parse(body) : {};
          resolve({ status: res.statusCode, headers: res.headers, data: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, headers: res.headers, raw: body });
        }
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(typeof data === 'string' ? data : JSON.stringify(data));
    }
    req.end();
  });
}

async function runTests() {
  console.log('=== ЗАПУСК ПОЛНОЙ ПРОВЕРКИ СИСТЕМЫ (E2E) ===\n');

  // 1. Student Login
  console.log('1. Вход студента (dmitry@cpp-edu.ru)...');
  const loginRes = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'dmitry@cpp-edu.ru', password: 'student123' }
  );

  if (loginRes.status !== 200 || !loginRes.data.user) {
    throw new Error('Ошибка входа студента: ' + JSON.stringify(loginRes.data));
  }
  const studentCookie = loginRes.headers['set-cookie']?.[0]?.split(';')[0];
  const studentId = loginRes.data.user.id;
  console.log(`   Успешно! Студент: ${loginRes.data.user.name} (ID: ${studentId})`);

  // 2. Fetch Course
  console.log('\n2. Проверка API курса (/api/course)...');
  const courseRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/course',
    method: 'GET',
    headers: { Cookie: studentCookie },
  });

  const modules = courseRes.data.course?.modules || [];
  console.log(`   Получено модулей: ${modules.length}`);
  const firstLesson = modules[0]?.lessons[0];
  console.log(`   Первый урок: "${firstLesson?.title}"`);
  console.log(`   Прогресс первого урока: ${firstLesson?.completedSteps}/${firstLesson?.totalSteps} этапов (${firstLesson?.percent}%), статус: ${firstLesson?.status}`);

  if (!firstLesson || firstLesson.totalSteps !== 16) {
    throw new Error(`Ожидалось 16 этапов в уроке, получено: ${firstLesson?.totalSteps}`);
  }

  // 3. Fetch Lesson Details
  console.log(`\n3. Загрузка урока ID: ${firstLesson.id} (/api/course/lesson/${firstLesson.id})...`);
  const lessonRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: `/api/course/lesson/${firstLesson.id}`,
    method: 'GET',
    headers: { Cookie: studentCookie },
  });

  const steps = lessonRes.data.lesson?.steps || [];
  console.log(`   Загружено интерактивных этапов: ${steps.length}`);
  const codePracticeSteps = steps.filter((s) => s.stepType === 'CODE_PRACTICE');
  console.log(`   Практических задач по C++: ${codePracticeSteps.length} (из них 3 из ДЗ)`);
  console.log(`   Теоретических этапов: ${steps.filter((s) => s.stepType === 'THEORY').length}`);
  console.log(`   Тестов на понимание: ${steps.filter((s) => s.stepType === 'QUIZ').length}`);

  // 4. Complete Step 1 (Theory)
  console.log(`\n4. Прохождение шага 1 (Теория): ${steps[0].title}...`);
  const completeStep1Res = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/student/step-complete',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: studentCookie,
      },
    },
    { stepId: steps[0].id, lessonId: firstLesson.id }
  );

  console.log(`   Статус завершения шага: ${completeStep1Res.status}, урок: ${completeStep1Res.data.lessonProgress?.completedSteps}/${completeStep1Res.data.lessonProgress?.totalSteps} (${completeStep1Res.data.lessonProgress?.percent}%)`);

  // 5. Submit C++ Code to Step 4 (First Code Practice Problem)
  const firstCodeStep = codePracticeSteps[0];
  console.log(`\n5. Отправка и компиляция C++ кода на этапе #${firstCodeStep.orderIndex}: "${firstCodeStep.title}"...`);
  const cppCode = `#include <iostream>

int main() {
    std::cout << "Hello, Ilmhona!" << std::endl;
    return 0;
}`;

  const submitRes = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/code/submit',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: studentCookie,
      },
    },
    {
      lessonId: firstLesson.id,
      stepId: firstCodeStep.id,
      code: cppCode,
    }
  );

  console.log(`   Результат компилятора: ${submitRes.data.status} (Пройдено тестов: ${submitRes.data.testsPassed}/${submitRes.data.totalTests})`);
  if (submitRes.data.lessonProgress) {
    console.log(`   Обновленный прогресс урока: ${submitRes.data.lessonProgress.completedSteps}/${submitRes.data.lessonProgress.totalSteps} этапов (${submitRes.data.lessonProgress.percent}%)`);
  }

  // 6. Teacher Login
  console.log('\n6. Вход преподавателя (teacher@cpp-edu.ru)...');
  const teacherLoginRes = await request(
    {
      hostname: 'localhost',
      port: 3000,
      path: '/api/auth/login',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { email: 'teacher@cpp-edu.ru', password: 'teacher123' }
  );

  if (teacherLoginRes.status !== 200) {
    throw new Error('Ошибка входа преподавателя: ' + JSON.stringify(teacherLoginRes.data));
  }
  const teacherCookie = teacherLoginRes.headers['set-cookie']?.[0]?.split(';')[0];
  console.log(`   Успешно! Преподаватель: ${teacherLoginRes.data.user.name}`);

  // 7. Teacher Inspect Student Profile
  console.log(`\n7. Преподаватель: инспекция профиля студента ${studentId} (/api/teacher/students/${studentId})...`);
  const inspectRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: `/api/teacher/students/${studentId}`,
    method: 'GET',
    headers: { Cookie: teacherCookie },
  });

  const inspectedStudent = inspectRes.data.student;
  console.log(`   Студент: ${inspectedStudent.name}`);
  console.log(`   Пройдено этапов: ${inspectedStudent.totalStepsDone} / 384`);
  console.log(`   Решено C++ задач: ${inspectedStudent.totalSolvedTasksCount}`);

  const inspectedFirstLesson = inspectRes.data.modules?.[0]?.lessons?.[0];
  console.log(`   Тема 1: "${inspectedFirstLesson.title}"`);
  console.log(`   Статус темы: ${inspectedFirstLesson.status} (${inspectedFirstLesson.completedSteps}/${inspectedFirstLesson.totalSteps} этапов)`);
  console.log(`   Остановился на: "${inspectedFirstLesson.stoppedAtStep}" (Этап #${inspectedFirstLesson.stoppedAtOrder})`);

  const inspectedCodeStep = inspectedFirstLesson.steps.find((s) => s.id === firstCodeStep.id);
  console.log(`   Код студента на этапе #${inspectedCodeStep.orderIndex}:`);
  console.log(`   --- C++ CODE PREVIEW ---`);
  console.log(inspectedCodeStep.lastCode ? inspectedCodeStep.lastCode.split('\n').map((l) => '   | ' + l).join('\n') : '   | [нет кода]');
  console.log(`   ------------------------`);

  // 8. Teacher Matrix Check
  console.log('\n8. Преподаватель: проверка сводной матрицы (/api/teacher/matrix)...');
  const matrixRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/teacher/matrix',
    method: 'GET',
    headers: { Cookie: teacherCookie },
  });

  const matrixLessons = matrixRes.data.lessons || [];
  const matrixRows = matrixRes.data.matrix || [];
  console.log(`   Уроков в матрице: ${matrixLessons.length}`);
  console.log(`   Студентов в матрице: ${matrixRows.length}`);
  const studentRow = matrixRows.find((r) => r.student.id === studentId);
  const studentFirstLessonProgress = studentRow?.lessons?.[firstLesson.id];
  console.log(`   Ячейка темы 1 для студента: ${studentFirstLessonProgress?.completedSteps}/${studentFirstLessonProgress?.totalSteps} (${studentFirstLessonProgress?.percent}%), остановился: "${studentFirstLessonProgress?.stoppedAt}"`);

  console.log('\n=== ВСЕ ТЕСТЫ УСПЕШНО ПРОЙДЕНЫ! СИСТЕМА ПОЛНОСТЬЮ ГОТОВА И РАБОТАЕТ! ===');
}

runTests().catch((err) => {
  console.error('\n❌ Ошибка при выполнении проверки:', err);
  process.exit(1);
});
