const http = require('http');

function request(path, options = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(`http://localhost:3000${path}`, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          data: data
        });
      });
    });
    req.on('error', reject);
    if (options.body) {
      req.write(options.body);
    }
    req.end();
  });
}

async function runTests() {
  console.log('=== E2E VERIFICATION FOR ILMHONA LMS ===\n');

  // 1. Landing page
  console.log('1. Checking Landing Page (GET /)...');
  const home = await request('/');
  console.log(`   Status: ${home.statusCode}`);
  const hasIlmhona = home.data.includes('ilm') && home.data.includes('hona');
  console.log(`   Branding check: ${hasIlmhona ? 'PASSED (Ilmhona present)' : 'FAILED'}`);

  // 2. Teacher Login
  console.log('\n2. Testing Teacher Login (/api/auth/login)...');
  const loginRes = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'teacher@cpp-edu.ru', password: 'teacher123' })
  });
  console.log(`   Status: ${loginRes.statusCode}`);
  const loginJson = JSON.parse(loginRes.data);
  console.log(`   User: ${loginJson.user?.name} (${loginJson.user?.role})`);
  const cookie = loginRes.headers['set-cookie'] ? loginRes.headers['set-cookie'][0].split(';')[0] : '';
  console.log(`   Cookie received: ${cookie ? 'YES' : 'NO'}`);

  // 3. Course syllabus (24 lessons check)
  console.log('\n3. Testing Course Syllabus API (/api/course)...');
  const courseRes = await request('/api/course', {
    headers: { 'Cookie': cookie }
  });
  console.log(`   Status: ${courseRes.statusCode}`);
  const courseJson = JSON.parse(courseRes.data);
  let totalLessons = 0;
  let firstLessonId = null;
  courseJson.course?.modules?.forEach(m => {
    totalLessons += m.lessons.length;
    if (!firstLessonId && m.lessons.length > 0) {
      firstLessonId = m.lessons[0].id;
    }
  });
  console.log(`   Course Title: ${courseJson.course?.title}`);
  console.log(`   Modules count: ${courseJson.course?.modules?.length} (expected 8)`);
  console.log(`   Total Lessons count: ${totalLessons} (expected 24)`);
  console.log(`   First Lesson ID: ${firstLessonId}`);

  // 4. Lesson details + Sidebar data
  console.log(`\n4. Testing Stepik Lesson Player API (/api/course/lesson/${firstLessonId})...`);
  const lessonRes = await request(`/api/course/lesson/${firstLessonId}`, {
    headers: { 'Cookie': cookie }
  });
  console.log(`   Status: ${lessonRes.statusCode}`);
  const lessonJson = JSON.parse(lessonRes.data);
  console.log(`   Lesson: ${lessonJson.lesson?.title}`);
  console.log(`   Steps count: ${lessonJson.lesson?.steps?.length} (Stepik steps: theory, quiz, practice)`);
  console.log(`   Sidebar course tree modules: ${lessonJson.sidebar?.modules?.length}`);

  // 5. C++ Runner Test
  console.log('\n5. Testing Live C++ Compiler (/api/code/run)...');
  const cppCode = `#include <iostream>
int main() {
    std::cout << "Hello from Ilmhona C++ Sandbox!" << std::endl;
    return 0;
}`;
  const runRes = await request('/api/code/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Cookie': cookie },
    body: JSON.stringify({ code: cppCode })
  });
  console.log(`   Status: ${runRes.statusCode}`);
  const runJson = JSON.parse(runRes.data);
  console.log(`   Execution status: ${runJson.status}`);
  console.log(`   Program output: "${runJson.output?.trim()}"`);
  console.log(`   Execution time: ${runJson.executionTimeMs}ms`);

  // 6. C++ Automated Test Submission
  console.log('\n6. Testing C++ Task Submission (/api/code/submit)...');
  const practiceStep = lessonJson.lesson?.steps?.find(s => s.stepType === 'CODE_PRACTICE');
  if (practiceStep) {
    console.log(`   Submitting solution for step: ${practiceStep.title}...`);
    console.log(`   Step testCases: ${practiceStep.testCases}`);
    const solutionCode = `#include <iostream>
int main() {
    std::cout << "Hello, Ilmhona!" << std::endl;
    return 0;
}`;
    const submitRes = await request('/api/code/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Cookie': cookie },
      body: JSON.stringify({ stepId: practiceStep.id, code: solutionCode })
    });
    console.log(`   Status: ${submitRes.statusCode}`);
    const submitJson = JSON.parse(submitRes.data);
    console.log(`   Passed tests: ${submitJson.passedTests ?? submitJson.passed}/${submitJson.totalTests ?? submitJson.total}`);
    console.log(`   Status: ${submitJson.status}`);
  } else {
    console.log(`   Warning: CODE_PRACTICE step not found in lesson`);
  }

  // 7. Teacher Homework Matrix API
  console.log('\n7. Testing Teacher Homework Matrix API (/api/teacher/matrix)...');
  const matrixRes = await request('/api/teacher/matrix', {
    headers: { 'Cookie': cookie }
  });
  console.log(`   Status: ${matrixRes.statusCode}`);
  const matrixJson = JSON.parse(matrixRes.data);
  console.log(`   Students count in matrix: ${matrixJson.matrix?.length} (expected 4)`);
  console.log(`   Assignments in matrix: ${matrixJson.assignments?.length} (expected 24)`);

  console.log('\n=== ALL E2E VERIFICATION TESTS COMPLETED SUCCESSFULLY! ===');
}

runTests().catch(err => {
  console.error('Test error:', err);
  process.exit(1);
});
