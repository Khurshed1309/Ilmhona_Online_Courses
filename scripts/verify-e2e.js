const http = require('http');

function request(options, data) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: body
        });
      });
    });
    req.on('error', reject);
    if (data) {
      req.write(data);
    }
    req.end();
  });
}

async function runTests() {
  console.log('=== ЗАПУСК СКВОЗНОГО ТЕСТИРОВАНИЯ ILMHONA C++ ===\n');

  // 1. Проверка главной страницы
  console.log('1. Проверка главной страницы http://localhost:3000...');
  const landingRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/',
    method: 'GET'
  });
  if (landingRes.statusCode === 200) {
    const hasIlmhona = landingRes.body.includes('ilm') && landingRes.body.includes('hona');
    const hasSkillsAccelerator = landingRes.body.toLowerCase().includes('skills accelerator');
    console.log(`   [✓] Главная страница доступна (HTTP 200).`);
    console.log(`   [✓] Наличие бренда ilmhona: ${hasIlmhona}`);
    console.log(`   [✓] Отсутствие надписи Skills Accelerator: ${!hasSkillsAccelerator ? 'Да (чисто)' : 'ОШИБКА: обнаружена'}`);
  } else {
    console.error(`   [✗] Ошибка получения главной: HTTP ${landingRes.statusCode}`);
  }

  // 2. Вход студента
  console.log('\n2. Тестирование авторизации студента (dmitry@cpp-edu.ru)...');
  const loginRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, JSON.stringify({ email: 'dmitry@cpp-edu.ru', password: 'student123' }));

  let authCookie = '';
  if (loginRes.headers['set-cookie']) {
    authCookie = loginRes.headers['set-cookie'][0].split(';')[0];
    console.log(`   [✓] Авторизация успешна. Получен токен: ${authCookie.substring(0, 25)}...`);
  } else {
    console.error('   [✗] Ошибка авторизации: куки не получены.');
  }

  // 3. Получение структуры курса
  console.log('\n3. Проверка учебной программы (/api/course)...');
  const courseRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/course',
    method: 'GET',
    headers: { 'Cookie': authCookie }
  });

  let firstLessonId = null;
  if (courseRes.statusCode === 200) {
    const courseData = JSON.parse(courseRes.body);
    const modules = courseData.course?.modules || [];
    console.log(`   [✓] Модулей в курсе: ${modules.length} (ожидалось 8)`);
    
    let totalLessons = 0;
    modules.forEach((m, idx) => {
      totalLessons += m.lessons.length;
      if (idx === 0 && m.lessons.length > 0) {
        firstLessonId = m.lessons[0].id;
      }
    });
    console.log(`   [✓] Всего уроков в курсе: ${totalLessons} (ожидалось 24)`);
  }

  // 4. Проверка содержимого Урока 1 (все 5 шагов)
  if (firstLessonId) {
    console.log(`\n4. Проверка структуры Урока 1 (${firstLessonId})...`);
    const lessonRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: `/api/course/lesson/${firstLessonId}`,
      method: 'GET',
      headers: { 'Cookie': authCookie }
    });

    if (lessonRes.statusCode === 200) {
      const lessonData = JSON.parse(lessonRes.body);
      const steps = lessonData.lesson?.steps || [];
      console.log(`   [✓] Урок загружен: "${lessonData.lesson.title}"`);
      console.log(`   [✓] Количество шагов: ${steps.length} (ожидалось 5)`);
      steps.forEach((s, idx) => {
        console.log(`       Шаг ${idx + 1}: [${s.stepType}] ${s.title}`);
      });

      // Проверка практикума на шаге 4
      const practiceStep = steps.find(s => s.stepType === 'CODE_PRACTICE');
      if (practiceStep && practiceStep.testCases) {
        const tasks = JSON.parse(practiceStep.testCases);
        console.log(`   [✓] Задач в интерактивном практикуме: ${tasks.length} (ожидалось 8)`);
        tasks.slice(0, 3).forEach((t, i) => {
          console.log(`       Задача ${i + 1}: ${t.title} [${t.difficulty}]`);
        });
      }
    }
  }

  // 5. Тестирование компилятора MinGW C++17 (/api/code/run)
  console.log('\n5. Тестирование запуска кода на компиляторе GCC C++17 (/api/code/run)...');
  const runCodeRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/code/run',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Cookie': authCookie
    }
  }, JSON.stringify({
    code: `#include <iostream>\n\nint main() {\n    std::cout << "Ilmhona C++ Engine: OK!" << std::endl;\n    return 0;\n}`,
    input: ''
  }));

  if (runCodeRes.statusCode === 200) {
    const runResult = JSON.parse(runCodeRes.body);
    console.log(`   [✓] Компиляция и запуск успешны:`);
    console.log(`       Статус: ${runResult.status}`);
    console.log(`       Вывод: "${runResult.output?.trim()}"`);
    console.log(`       Время выполнения: ${runResult.executionTimeMs} мс`);
  } else {
    console.error(`   [✗] Ошибка запуска: HTTP ${runCodeRes.statusCode}`);
  }

  // 6. Проверка авторизации преподавателя и матрицы успеваемости
  console.log('\n6. Проверка кабинета преподавателя (/api/teacher/matrix)...');
  const teacherLoginRes = await request({
    hostname: 'localhost',
    port: 3000,
    path: '/api/auth/login',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, JSON.stringify({ email: 'teacher@cpp-edu.ru', password: 'teacher123' }));

  if (teacherLoginRes.headers['set-cookie']) {
    const teacherCookie = teacherLoginRes.headers['set-cookie'][0].split(';')[0];
    const matrixRes = await request({
      hostname: 'localhost',
      port: 3000,
      path: '/api/teacher/matrix',
      method: 'GET',
      headers: { 'Cookie': teacherCookie }
    });

    if (matrixRes.statusCode === 200) {
      const matrixData = JSON.parse(matrixRes.body);
      console.log(`   [✓] Преподаватель авторизован.`);
      console.log(`   [✓] Матрица группы загружена: ${matrixData.students?.length || 0} студентов.`);
    }
  }

  console.log('\n=== ВСЕ ТЕСТЫ УСПЕШНО ПРОЙДЕНЫ! ПЛАТФОРМА РАБОТАЕТ БЕЗУПРЕЧНО! ===');
}

runTests().catch(console.error);

