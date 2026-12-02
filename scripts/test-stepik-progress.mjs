// Run only against a disposable local preview with schema and the Stepik import active.
// STEP_PROGRESS_TEST_ORIGIN defaults to localhost:3100. DATABASE_URL and
// DATABASE_URL_UNPOOLED must point to the same disposable local preview database.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { EXAM_DURATION_MS } from '../src/lib/exam.ts';
import { studyPercent } from '../src/lib/study-metrics.ts';
import { PrismaClient } from '@prisma/client';
import { pauseCppCourse } from './pause-cpp-course.cjs';

const origin = new URL(process.env.STEP_PROGRESS_TEST_ORIGIN ?? 'http://127.0.0.1:3100');
const local = ['127.0.0.1', 'localhost'];
assert(local.includes(origin.hostname) && origin.protocol === 'http:' && !origin.username && !origin.password);
const databaseUrls = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'].map(key => new URL(process.env[key]));
assert(databaseUrls.every(url => local.includes(url.hostname) && ['postgresql:', 'postgres:'].includes(url.protocol)),
  'Refusing to write outside a local test database');
assert.equal(databaseUrls[0].host + databaseUrls[0].pathname, databaseUrls[1].host + databaseUrls[1].pathname,
  'Both Prisma URLs must use the same test database');

const db = new PrismaClient();
const nonce = randomBytes(8).toString('hex');
const password = randomBytes(18).toString('hex');
const userIds = [];
let groupId;
let cppCourseId;
async function api(path, { cookie, body, expected = 200 } = {}) {
  const response = await fetch(new URL(path, origin), {
    headers: { ...(cookie ? { cookie } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
    ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    redirect: 'error',
  });
  const data = await response.json();
  assert.equal(response.status, expected, path + ' ' + JSON.stringify(data).slice(0, 350));
  return { data, cookie: response.headers.get('set-cookie')?.split(';')[0] };
}
async function addUser(role, name) {
  const email = 'progress-' + name + '-' + nonce + '@example.test';
  const user = await db.user.create({ data: {
    email, name, role, passwordHash: await bcrypt.hash(password, 8),
    groupId: role === 'STUDENT' ? groupId : undefined,
  } });
  userIds.push(user.id);
  const response = await api('/api/auth/login', { body: { email, password } });
  assert(response.cookie);
  return { ...user, cookie: response.cookie };
}
const lessonId = 'stepik-58852-lesson-265110';
const lessonEndpoint = '/api/course/lesson/' + lessonId;
const catalogEndpoint = '/api/course?course=python-practice';
function fixtureEligible(step) {
  return ['THEORY', 'VIDEO'].includes(step.stepType)
    || JSON.parse(step.quizData ?? '{}').grading === 'verified';
}
const toRecord = (student, step) => ({ studentId: student.id, stepId: step.id, isCompleted: true, score: step.maxScore });

try {
  assert.equal((await db.course.findUnique({ where: { slug: 'python-practice' } }))?.id, 'stepik-58852-course',
    'Start with the isolated Stepik preview seed.');
  const teacher = await addUser('TEACHER', 'teacher');
  groupId = (await db.group.create({ data: { name: 'Progress regression fixture', code: nonce, teacherId: teacher.id } })).id;
  const lastTheory = await addUser('STUDENT', 'theory');
  const lastCode = await addUser('STUDENT', 'code');
  const interactive = await addUser('STUDENT', 'interactive');
  const allDone = await addUser('STUDENT', 'all');
  const historical = await addUser('STUDENT', 'historic');
  const examStudent = await addUser('STUDENT', 'exam');
  const activeSteps = await db.lessonStep.findMany({
    where: { orderIndex: { gte: 0 }, lesson: { module: { courseId: 'stepik-58852-course' } } },
    orderBy: { orderIndex: 'asc' },
  });
  const available = activeSteps.filter(fixtureEligible);
  const sample = activeSteps.filter(step => step.lessonId === lessonId);
  const sampleAvailable = sample.filter(fixtureEligible);
  assert.equal(activeSteps.length, 967);
  assert.equal(available.length, 967);
  assert.equal(sample.length, 11);
  assert.equal(sampleAvailable.length, 11);
  const theory = sampleAvailable.find(step => step.stepType === 'THEORY');
  const code = sampleAvailable.find(step => step.stepType === 'CODE_PRACTICE' && step.solutionCode);
  assert(theory && code);
  const authored = activeSteps.filter(step => JSON.parse(step.quizData ?? '{}').materialOrigin === 'ilmhona');
  assert.equal(authored.length, 360);
  const examModules = await db.module.findMany({
    where: { courseId: 'stepik-58852-course', description: 'Проверочная работа' },
    include: { lessons: { where: { orderIndex: { gte: 0 } }, orderBy: { orderIndex: 'asc' } } },
    orderBy: { orderIndex: 'asc' },
  });
  assert.equal(examModules.length, 6);
  const [exam] = examModules;
  const [examLesson, secondExamLesson] = exam.lessons;
  assert(secondExamLesson);
  const examCode = activeSteps.find(step => step.lessonId === secondExamLesson.id &&
    step.stepType === 'CODE_PRACTICE' && step.solutionCode);
  const examQuiz = activeSteps.find(step => step.lessonId === examLesson.id && step.stepType === 'STEPIK_CHOICE');
  assert(examCode && examQuiz);
  const correctChoice = JSON.parse(examQuiz.quizData).accepted[0];
  const examLessonEndpoint = '/api/course/lesson/' + examLesson.id;
  const startEndpoint = '/api/course/exam/' + exam.id;
  const examKey = { studentId_moduleId: { studentId: examStudent.id, moduleId: exam.id } };
  const pending = await api(examLessonEndpoint, { expected: 401 });
  assert.equal(pending.data.lesson, undefined);
  assert.equal(pending.data.exam.state, 'sign_in');
  const publicCatalog = (await api(catalogEndpoint)).data.course.modules;
  const publicOutline = publicCatalog.find(module => module.id === exam.id);
  assert(publicOutline.lessons.every(lesson => lesson.steps.length === 0 && lesson.stepsCount > 0));
  const ready = await api(examLessonEndpoint, { cookie: examStudent.cookie, expected: 423 });
  assert.equal(ready.data.lesson, undefined);
  assert.equal(ready.data.exam.state, 'ready');
  assert.equal(await db.examAttempt.count({ where: { studentId: examStudent.id } }), 0);
  const quizWrite = expected => api('/api/student/step-complete', { cookie: examStudent.cookie,
    body: { stepId: examQuiz.id, answers: correctChoice }, expected });
  const codeWrite = expected => api('/api/code/submit', { cookie: examStudent.cookie,
    body: { stepId: examCode.id, code: examCode.solutionCode }, expected });
  const codeRun = expected => api('/api/code/run', { cookie: examStudent.cookie,
    body: { stepId: examCode.id, code: 'print(42)', language: 'python' }, expected });
  await quizWrite(423);
  await codeWrite(423);
  await codeRun(423);
  await api(startEndpoint, { cookie: teacher.cookie, body: {}, expected: 403 });
  await api('/api/course/exam/' + publicCatalog.find(module => !module.exam).id, { cookie: examStudent.cookie, body: {}, expected: 404 });
  assert.equal((await api(examLessonEndpoint, { cookie: teacher.cookie })).data.lesson.exam.state, 'review');
  const starts = await Promise.all(Array.from({ length: 2 }, () => api(startEndpoint, { cookie: examStudent.cookie, body: {} })));
  const savedAttempt = await db.examAttempt.findUniqueOrThrow({ where: examKey });
  assert.equal(savedAttempt.expiresAt.getTime() - savedAttempt.startedAt.getTime(), EXAM_DURATION_MS);
  for (const { data } of starts) {
    assert.equal(data.exam.state, 'active');
    assert.equal(data.exam.expiresAt, savedAttempt.expiresAt.toISOString());
  }
  for (const lesson of [examLesson, secondExamLesson]) {
    const { data } = await api('/api/course/lesson/' + lesson.id, { cookie: examStudent.cookie });
    assert(data.lesson.steps.length > 0);
    assert.equal(data.lesson.exam.expiresAt, savedAttempt.expiresAt.toISOString());
  }
  assert.equal((await api(examLessonEndpoint, { cookie: lastTheory.cookie, expected: 423 })).data.exam.state, 'ready');
  assert.equal((await codeRun(200)).data.output.trim(), '42');
  assert.equal((await codeWrite(200)).data.status, 'ACCEPTED');
  assert.equal((await quizWrite(200)).data.stepCompleted, true);
  const codeProgress = { studentId_stepId: { studentId: examStudent.id, stepId: examCode.id } };
  const accepted = await db.stepProgress.findUniqueOrThrow({ where: codeProgress });
  const expired = new Date(Date.now() - 1000);
  await db.examAttempt.update({ where: examKey,
    data: { startedAt: new Date(expired.getTime() - EXAM_DURATION_MS), expiresAt: expired } });
  await quizWrite(423);
  await codeWrite(423);
  await codeRun(423);
  const closed = await api('/api/course/lesson/' + secondExamLesson.id, { cookie: examStudent.cookie, expected: 423 });
  assert.equal(closed.data.exam.state, 'expired');
  assert.equal(closed.data.lesson, undefined);
  const retry = (await api(startEndpoint, { cookie: examStudent.cookie, body: {} })).data.exam;
  assert.deepEqual([retry.state, retry.expiresAt], ['expired', expired.toISOString()]);
  assert.deepEqual(await db.stepProgress.findUniqueOrThrow({ where: codeProgress }), accepted);
  for (const module of examModules) {
    await api('/api/course/exam/' + module.id, { cookie: interactive.cookie, body: {} });
  }
  console.log('Timed exams: access, one shared deadline, concurrent starts, expiration and retained progress.');

  const wrongAnswer = (task, correct) => {
    switch (task.kind) {
      case 'choice': {
        const distractor = task.options.findIndex((_, i) => !correct.includes(i));
        assert.notEqual(distractor, -1);
        return task.multiple ? [...correct, distractor] : [distractor];
      }
      case 'matching': return correct.map((value, i) => i ? value : (value + 1) % task.options.length);
      case 'fill-blanks': return correct.map((value, i) => i ? value : task.options[i].find(option => option !== value) ?? value + '!');
      case 'sorting': return [correct[1], correct[0], ...correct.slice(2)];
      case 'table': return correct.map((value, i) => i ? value : [(value[0] + 1) % task.columns.length]);
      default: throw new Error('Unexpected exercise kind ' + task.kind);
    }
  };
  const refreshed = new Map();
  for (const step of authored) {
    const { interaction, accepted, survey } = JSON.parse(step.quizData);
    const correct = survey ? [0] : accepted[0];
    const wrong = survey ? [-1] : wrongAnswer(interaction, correct);
    const endpoint = '/api/student/step-complete';
    const post = answers => api(endpoint, { cookie: interactive.cookie, body: { stepId: step.id, answers } });
    const rejected = (await post(wrong)).data;
    assert.deepEqual([rejected.stepCompleted, rejected.score], [false, 0], step.id);
    const result = (await post(correct)).data;
    assert.deepEqual([result.stepCompleted, result.score], [true, step.maxScore], step.id);
    if (survey) {
      assert.equal(result.score, 0, step.id);
      const another = (await post([interaction.options.length - 1])).data;
      assert.deepEqual([another.stepCompleted, another.score], [true, 0], step.id);
    }
    const rejectedRetry = (await post(wrong)).data;
    assert.deepEqual([rejectedRetry.stepCompleted, rejectedRetry.score], [false, 0], step.id);
    if (!refreshed.has(step.stepType)) refreshed.set(step.stepType, step);
  }
  const saved = await db.stepProgress.findMany({ where: { studentId: interactive.id } });
  assert.equal(saved.length, 360);
  const savedById = new Map(saved.map(row => [row.stepId, row]));
  for (const step of authored) {
    const record = savedById.get(step.id);
    assert.deepEqual([record.isCompleted, record.score], [true, step.maxScore], step.id);
  }
  for (const step of refreshed.values()) {
    const { data } = await api('/api/course/lesson/' + step.lessonId, { cookie: interactive.cookie });
    const publicStep = data.lesson.steps.find(row => row.id === step.id);
    assert.equal(publicStep.isCompleted, true);
    assert.equal(JSON.stringify(publicStep).includes('"accepted":'), false);
  }
  const catalogIds = await db.lesson.findMany({ where: { orderIndex: { gte: 0 }, module: { courseId: 'stepik-58852-course' } }, select: { id: true } });
  const availableLessons = new Set(available.map(step => step.lessonId));
  const noCredit = catalogIds.find(item => !availableLessons.has(item.id));
  assert.equal(catalogIds.length, 64);
  assert.equal(availableLessons.size, 64);
  assert.equal(noCredit, undefined);
  const hiddenIntro = await db.lesson.findMany({ where: { orderIndex: { lt: 0 }, module: { courseId: 'stepik-58852-course' } }, include: { steps: true } });
  assert.equal(hiddenIntro.length, 3);
  assert.equal(await db.lessonStep.count({ where: { orderIndex: { lt: 0 }, lesson: { module: { courseId: 'stepik-58852-course' } } } }), 27);
  const hiddenSurvey = hiddenIntro.flatMap(lesson => lesson.steps).find(step => JSON.parse(step.quizData ?? '{}').survey);
  assert(hiddenSurvey);
  await db.stepProgress.create({ data: toRecord(interactive, hiddenSurvey) });
  await api('/api/student/step-complete', { cookie: interactive.cookie, body: { stepId: hiddenSurvey.id, answers: [0] }, expected: 404 });
  await api('/api/course/lesson/' + hiddenSurvey.lessonId, { cookie: interactive.cookie, expected: 404 });
  assert(await db.stepProgress.findUnique({ where: { studentId_stepId: { studentId: interactive.id, stepId: hiddenSurvey.id } } }), 'Archived survey history must survive');
  await db.stepProgress.createMany({ data: [
    ...sampleAvailable.filter(step => step.id !== theory.id).map(step => toRecord(lastTheory, step)),
    ...sampleAvailable.filter(step => step.id !== code.id).map(step => toRecord(lastCode, step)),
    ...available.map(step => toRecord(allDone, step)),
  ] });

  await db.lessonProgress.create({ data: { studentId: historical.id, lessonId, isCompleted: true,
    percent: 100, totalSteps: 11, completedSteps: 11 } });
  const previous = (await api(lessonEndpoint, { cookie: historical.cookie })).data.sidebar.modules
    .flatMap(module => module.lessons).find(lesson => lesson.id === lessonId);
  assert.deepEqual([previous.isCompleted, previous.completedSteps, previous.totalSteps], [true, 0, 11]);
  assert.equal((await db.lessonProgress.findUnique({
    where: { studentId_lessonId: { studentId: historical.id, lessonId } },
  })).totalSteps, 11, 'Read must not rewrite historical records');

  const initial = await api(lessonEndpoint, { cookie: lastTheory.cookie });
  const initialCode = initial.data.lesson.steps.find(step => step.id === code.id);
  assert.equal(initialCode.userCode, null, 'A starter template is not a saved submission');
  assert.equal(initialCode.userCodeUpdatedAt, null);
  const guestLesson = (await api(lessonEndpoint)).data.lesson;
  assert.equal(guestLesson.draftOwner, undefined);
  assert(guestLesson.steps.every(step => step.userCode === null && step.userCodeUpdatedAt === null),
    'Guest lesson responses must not contain another student\'s code or version');
  const scoped = initial.data.sidebar.modules.flatMap(module => module.lessons).find(lesson => lesson.id === lessonId);
  assert.deepEqual([scoped.study.completedAll, scoped.study.availableSteps, scoped.study.allSteps], [10, 11, 11]);
  assert.equal(initial.data.lesson.steps.length, 11);
  assert.equal(initial.data.lesson.steps.filter(step => step.progressEligible).length, 11);
  assert.equal(initial.data.sidebar.modules.flatMap(module => module.lessons).find(lesson => lesson.id === lessonId).completedSteps, 10);

  const theoryResult = (await api('/api/student/step-complete', { cookie: lastTheory.cookie, body: { stepId: theory.id } })).data;
  assert.deepEqual([theoryResult.completedSteps, theoryResult.totalSteps, theoryResult.percent, theoryResult.isLessonCompleted], [11, 11, 100, true]);

  const wrong = (await api('/api/code/submit', { cookie: lastCode.cookie,
    body: { stepId: code.id, code: 'print("definitely-wrong-output")' } })).data;
  assert.equal(wrong.status, 'WRONG_ANSWER');
  assert(Number.isFinite(Date.parse(wrong.userCodeUpdatedAt)), 'Every saved attempt exposes its server version');
  const rejectedCode = (await api(lessonEndpoint, { cookie: lastCode.cookie })).data.lesson.steps.find(step => step.id === code.id);
  assert.equal(rejectedCode.userCode, 'print("definitely-wrong-output")');
  assert.equal(rejectedCode.userCodeUpdatedAt, wrong.userCodeUpdatedAt);
  assert.deepEqual([wrong.lessonProgress.completedSteps, wrong.lessonProgress.totalSteps, wrong.lessonProgress.isCompleted],
    [10, 11, false]);
  const codeResult = (await api('/api/code/submit', { cookie: lastCode.cookie, body: { stepId: code.id, code: code.solutionCode } })).data;
  assert.equal(codeResult.status, 'ACCEPTED');
  const acceptedCode = (await api(lessonEndpoint, { cookie: lastCode.cookie })).data.lesson.steps.find(step => step.id === code.id);
  assert.equal(acceptedCode.userCode, code.solutionCode);
  assert.equal(acceptedCode.userCodeUpdatedAt, codeResult.userCodeUpdatedAt);
  assert(Date.parse(codeResult.userCodeUpdatedAt) >= Date.parse(wrong.userCodeUpdatedAt));
  const otherStudentCode = (await api(lessonEndpoint, { cookie: lastTheory.cookie })).data.lesson.steps.find(step => step.id === code.id);
  assert.equal(otherStudentCode.userCode, null, 'Draft versions remain scoped to the signed-in student');
  const { completedSteps, totalSteps, percent, isCompleted } = codeResult.lessonProgress;
  assert.deepEqual([completedSteps, totalSteps, percent, isCompleted], [11, 11, 100, true]);
  assert.equal(await db.lessonProgress.count({ where: { lessonId, isCompleted: true, studentId: { in: [lastTheory.id, lastCode.id] } } }), 2);

  const course = (await api(catalogEndpoint, { cookie: allDone.cookie })).data.course;
  assert.deepEqual([course.catalogLessonCount, course.completedLessons, course.totalLessons, course.totalPercent], [64, 64, 64, 100]);
  assert.deepEqual([course.study.completedAll, course.study.completedAvailable, course.study.availableSteps, course.study.allSteps], [967, 967, 967, 967]);
  assert.equal(studyPercent(course.study.completedAll, course.study.allSteps), 100);
  assert.equal(course.study.unavailableExercises, 0);
  assert.equal(course.study.completedExercises, 798);
  assert.equal(course.modules.filter(module => module.exam?.state === 'completed').length, 6);
  assert.equal((await api(startEndpoint, { cookie: allDone.cookie, body: {} })).data.exam.state, 'completed');
  assert.equal(await db.examAttempt.count({ where: { studentId: allDone.id } }), 0);
  // Pausing C++ hides its API surface without deleting its curriculum or history.
  const cpp = await db.course.findUnique({ where: { slug: 'cpp-for-beginners' } });
  assert(cpp);
  cppCourseId = cpp.id;
  assert.equal(cpp.isPublished, true, 'The release keeps existing C++ available');
  const cppCatalog = (await api('/api/course?course=cpp-for-beginners')).data;
  assert.equal(cppCatalog.course.catalogLessonCount, 24);
  assert.deepEqual(cppCatalog.courses.map(item => item.slug), ['python-practice']);
  assert.equal((await api('/api/course?course=python-lvl-0')).data.course.catalogLessonCount, 52);
  await api('/api/teacher/students', { cookie: historical.cookie, expected: 403 });
  const otherTeacher = await addUser('TEACHER', 'other-teacher');
  const otherRoster = (await api('/api/teacher/students', { cookie: otherTeacher.cookie })).data;
  assert.deepEqual(otherRoster.students, []);
  await api('/api/teacher/students/' + lastCode.id, { cookie: otherTeacher.cookie, expected: 404 });
  await api('/api/teacher/review?id=' + codeResult.submissionId, { cookie: otherTeacher.cookie, expected: 404 });
  const cppLearner = await addUser('STUDENT', 'cpp');
  const cppCode = '#include <iostream>\nint main() { std::cout << 42; }';
  const cppRun = (await api('/api/code/run', { cookie: cppLearner.cookie,
    body: { language: 'cpp', code: cppCode, input: '' } })).data;
  assert.equal(cppRun.status, 'SUCCESS');
  assert.equal(cppRun.output.trim(), '42');
  const { assignment: cppCheck } = (await api('/api/teacher/assignments', { cookie: teacher.cookie,
    body: { title: 'C++ grading fixture ' + nonce, moduleId: cppCatalog.course.modules[0].id,
      testCases: JSON.stringify([{ input: '', expectedOutput: '42' }]) } })).data;
  const cppResult = (await api('/api/code/submit', { cookie: cppLearner.cookie,
    body: { assignmentId: cppCheck.id, code: cppCode } })).data;
  assert.equal(cppResult.status, 'ACCEPTED');
  assert.equal((await db.submission.findUniqueOrThrow({ where: { id: cppResult.submissionId } })).code, cppCode);
  await pauseCppCourse(db);
  const cppLessons = { module: { courseId: cpp.id } };
  assert.equal(await db.lesson.count({ where: cppLessons }), 24);
  const cppStep = await db.lessonStep.findFirst({
    where: { stepType: 'CODE_PRACTICE', orderIndex: { gte: 0 }, lesson: cppLessons },
    include: { lesson: true },
  });
  assert(cppStep);
  const beforeHiddenHistory = (await api('/api/student/progress', { cookie: historical.cookie })).data;
  const cppAssignment = await db.assignment.create({ data: {
    title: 'Hidden C++ fixture ' + nonce, description: 'Publication regression fixture',
    moduleId: cppStep.lesson.moduleId, lessonId: cppStep.lessonId, stepId: cppStep.id, groupId,
  } });
  const cppProgress = await db.stepProgress.create({ data: {
    ...toRecord(historical, cppStep), lastCode: 'int main() { return 0; }', completedAt: new Date(),
  } });
  const cppLessonProgress = await db.lessonProgress.create({ data: {
    studentId: historical.id, lessonId: cppStep.lessonId, isCompleted: true,
    percent: 100, completedSteps: 1, totalSteps: 1, completedAt: new Date(),
  } });
  const cppSubmissions = [];
  for (const target of [{ stepId: cppStep.id }, { assignmentId: cppAssignment.id }]) {
    cppSubmissions.push(await db.submission.create({ data: {
      ...target, studentId: historical.id, code: cppProgress.lastCode,
      language: 'cpp', status: 'ACCEPTED', score: cppStep.maxScore,
    } }));
  }
  // Simulate an existing published course atomically; a failure rolls back to hidden.
  const pausedCpp = await db.$transaction(async tx => {
    await tx.course.update({ where: { id: cpp.id }, data: { isPublished: true } });
    assert.equal((await pauseCppCourse(tx)).count, 1, 'Pause must hide an existing published C++ course');
    const paused = await tx.course.findUnique({ where: { id: cpp.id } });
    assert.equal(paused?.isPublished, false);
    return paused;
  });
  assert.equal((await pauseCppCourse(db)).count, 0, 'A second pause must be a no-op');
  assert.deepEqual(await db.course.findUnique({ where: { id: cpp.id } }), pausedCpp,
    'Repeated pause must not rewrite an already hidden course');

  const defaultCatalog = (await api('/api/course', { cookie: historical.cookie })).data;
  assert.equal(defaultCatalog.course.slug, 'python-practice');
  assert.equal(defaultCatalog.course.title, 'Python level 0');
  const pythonModuleId = course.modules[0].id;
  const pythonAssignment = (await api('/api/teacher/assignments', { cookie: teacher.cookie,
    body: { title: 'Python starter fixture ' + nonce, moduleId: pythonModuleId } })).data.assignment;
  assert(!pythonAssignment.starterCode.includes('#include'), 'Python assignments must not receive a C++ starter');
  const hiddenCatalog = (await api('/api/course?course=cpp-for-beginners', {
    cookie: historical.cookie, expected: 404,
  })).data;
  for (const catalog of [defaultCatalog, hiddenCatalog]) {
    assert(!catalog.courses.some(item => item.slug === cpp.slug), 'C++ must not appear in course listings');
  }
  assert.equal(hiddenCatalog.course, undefined);
  await api('/api/course/lesson/' + cppStep.lessonId, { cookie: historical.cookie, expected: 404 });
  await api('/api/student/step-complete', {
    cookie: historical.cookie, body: { stepId: cppStep.id }, expected: 404,
  });
  for (const target of [{ stepId: cppStep.id }, { assignmentId: cppAssignment.id }]) {
    await api('/api/code/submit', {
      cookie: historical.cookie, body: { ...target, code: cppProgress.lastCode }, expected: 404,
    });
  }
  const hiddenProgress = (await api('/api/student/progress', { cookie: historical.cookie })).data;
  assert(!hiddenProgress.achievements.some(achievement => /C\+\+/.test(achievement.title + achievement.description)),
    'C++-specific awards must not appear while the course is paused');
  assert(!codeResult.unlockedAchievements.some(title => /C\+\+/.test(title)),
    'Python submissions must not unlock C++ awards');
  for (const key of ['overallPercent', 'completedLessons', 'totalLessons', 'solvedTasks', 'totalSubmissions',
    'acceptedSubmissions', 'accuracyRate', 'weeklyProgress', 'study', 'streak', 'xp', 'level', 'recentSubmissions']) {
    assert.deepEqual(hiddenProgress[key], beforeHiddenHistory[key], 'Hidden C++ must not affect ' + key);
  }
  assert(!hiddenProgress.lastWeek.some(day => day.active), 'Hidden C++ must not activate the study calendar');
  for (const [path, cookie] of [
    ['/api/student/assignments', historical.cookie], ['/api/teacher/assignments', teacher.cookie],
  ]) {
    const assignments = (await api(path, { cookie })).data.assignments;
    assert(!assignments.some(item => item.id === cppAssignment.id), path + ' must hide the C++ assignment');
  }
  await api('/api/teacher/assignments', { cookie: teacher.cookie, expected: 404,
    body: { title: 'Unavailable C++ fixture ' + nonce, moduleId: cppStep.lesson.moduleId, lessonId: cppStep.lessonId } });
  await api('/api/teacher/review?id=' + codeResult.submissionId, { cookie: teacher.cookie });
  for (const submission of cppSubmissions) {
    await api('/api/teacher/review?id=' + submission.id, { cookie: teacher.cookie, expected: 404 });
    await api('/api/teacher/review', { cookie: teacher.cookie, expected: 404,
      body: { submissionId: submission.id, grade: 100, feedback: 'Must not change hidden history' } });
    assert.deepEqual(await db.submission.findUnique({ where: { id: submission.id } }), submission);
  }
  assert.equal(await db.submission.count({ where: { studentId: historical.id } }), cppSubmissions.length);
  assert.equal(await db.lesson.count({ where: cppLessons }), 24, 'The C++ curriculum must remain stored');
  assert.deepEqual(await db.stepProgress.findUnique({ where: { id: cppProgress.id } }), cppProgress);
  assert.deepEqual(await db.lessonProgress.findUnique({ where: { id: cppLessonProgress.id } }), cppLessonProgress);
  assert.deepEqual(await db.assignment.findUnique({ where: { id: cppAssignment.id } }), cppAssignment);

  const matrix = (await api('/api/teacher/matrix?course=python-practice', { cookie: teacher.cookie })).data;
  const student = matrix.matrix.find(row => row.student.id === allDone.id);
  assert.deepEqual([student.completedLessons, student.totalLessonsCount, student.overallPercent], [64, 64, 100]);
  assert.deepEqual([student.lessons[lessonId].completedSteps, student.lessons[lessonId].totalSteps], [11, 11]);
  assert.deepEqual(student.study, course.study);
  const stats = (await api('/api/teacher/stats?course=python-practice', { cookie: teacher.cookie })).data;
  const learner = stats.studentsProgress.find(row => row.id === allDone.id);
  assert.deepEqual([stats.totalLessons, learner.completedLessons, learner.percent, learner.isLagging], [64, 64, 100, false]);
  assert.deepEqual(learner.study, course.study);
  const roster = (await api('/api/teacher/students', { cookie: teacher.cookie })).data;
  assert.equal(roster.students.find(row => row.id === allDone.id).completedLessons, 64);
  const hiddenLearner = roster.students.find(row => row.id === historical.id);
  assert.deepEqual([hiddenLearner.totalSubmissions, hiddenLearner.acceptedSubmissions], [0, 0]);
  const learnerProgress = (await api('/api/student/progress', { cookie: allDone.cookie })).data;
  const pythonWeeks = learnerProgress.weeklyProgress.filter(module => module.courseTitle === course.title);
  assert.equal(pythonWeeks.reduce((sum, week) => sum + week.completedLessons, 0), 64);
  assert.equal(pythonWeeks.reduce((sum, week) => sum + week.study.allSteps, 0), 967);
  assert.equal(pythonWeeks.reduce((sum, week) => sum + week.study.completedAll, 0), 967);
  assert.equal(pythonWeeks.reduce((sum, week) => sum + week.totalLessons, 0), 64);
  const detail = (await api('/api/teacher/students/' + allDone.id, { cookie: teacher.cookie })).data;
  const details = detail.modules.flatMap(module => module.lessons);
  assert.equal(details.find(lesson => lesson.id === lessonId).completedSteps, 11);
  console.log('Stepik progress: correct and incorrect submissions on 360 steps, preserved archived surveys, persisted scores, teacher views, Python WASI and preserved hidden C++ history.');
} finally {
  if (cppCourseId) await db.course.update({ where: { id: cppCourseId }, data: { isPublished: true } });
  if (groupId) await db.assignment.deleteMany({ where: { groupId } });
  for (const id of userIds.slice(1)) await db.user.delete({ where: { id } });
  if (groupId) await db.group.delete({ where: { id: groupId } });
  if (userIds[0]) await db.user.delete({ where: { id: userIds[0] } });
  await db.$disconnect();
}
