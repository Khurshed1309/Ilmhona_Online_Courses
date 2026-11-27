// Run only against a disposable local preview with schema and the Stepik import active.
// STEP_PROGRESS_TEST_ORIGIN defaults to localhost:3100. DATABASE_URL and
// DATABASE_URL_UNPOOLED must point to the same disposable local preview database.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { studyPercent } from '../src/lib/study-metrics.ts';
import { PrismaClient } from '@prisma/client';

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
const catalogEndpoint = '/api/course?course=python-lvl-0';
function fixtureEligible(step) {
  return ['THEORY', 'VIDEO'].includes(step.stepType)
    || JSON.parse(step.quizData ?? '{}').grading === 'verified';
}
const toRecord = (student, step) => ({ studentId: student.id, stepId: step.id, isCompleted: true, score: step.maxScore });

try {
  assert.equal((await db.course.findUnique({ where: { slug: 'python-lvl-0' } }))?.id, 'stepik-58852-course',
    'Start with the isolated Stepik preview seed.');
  const teacher = await addUser('TEACHER', 'teacher');
  groupId = (await db.group.create({ data: { name: 'Progress regression fixture', code: nonce, teacherId: teacher.id } })).id;
  const lastTheory = await addUser('STUDENT', 'theory');
  const lastCode = await addUser('STUDENT', 'code');
  const allDone = await addUser('STUDENT', 'all');
  const historical = await addUser('STUDENT', 'historic');
  const activeSteps = await db.lessonStep.findMany({
    where: { orderIndex: { gte: 0 }, lesson: { module: { courseId: 'stepik-58852-course' } } },
    orderBy: { orderIndex: 'asc' },
  });
  const available = activeSteps.filter(fixtureEligible);
  const sample = activeSteps.filter(step => step.lessonId === lessonId);
  const sampleAvailable = sample.filter(fixtureEligible);
  assert.equal(activeSteps.length, 994);
  assert.equal(available.length, 631);
  assert.equal(sample.length, 11);
  assert.equal(sampleAvailable.length, 9);
  const blocked = sample.find(step => !fixtureEligible(step));
  const theory = sampleAvailable.find(step => step.stepType === 'THEORY');
  const code = sampleAvailable.find(step => step.stepType === 'CODE_PRACTICE' && step.solutionCode);
  assert(blocked && theory && code);
  const catalogIds = await db.lesson.findMany({ where: { module: { courseId: 'stepik-58852-course' } }, select: { id: true } });
  const availableLessons = new Set(available.map(step => step.lessonId));
  const noCredit = catalogIds.find(item => !availableLessons.has(item.id));
  assert.equal(catalogIds.length, 67);
  assert.equal(availableLessons.size, 65);
  assert(noCredit);
  await db.stepProgress.createMany({ data: [
    ...sampleAvailable.filter(step => step.id !== theory.id).map(step => toRecord(lastTheory, step)),
    ...sampleAvailable.filter(step => step.id !== code.id).map(step => toRecord(lastCode, step)),
    ...available.map(step => toRecord(allDone, step)),
  ] });

  await db.lessonProgress.create({ data: { studentId: historical.id, lessonId, isCompleted: true,
    percent: 100, totalSteps: 11, completedSteps: 11 } });
  const previous = (await api(lessonEndpoint, { cookie: historical.cookie })).data.sidebar.modules
    .flatMap(module => module.lessons).find(lesson => lesson.id === lessonId);
  assert.deepEqual([previous.isCompleted, previous.completedSteps, previous.totalSteps], [true, 0, 9]);
  assert.equal((await db.lessonProgress.findUnique({
    where: { studentId_lessonId: { studentId: historical.id, lessonId } },
  })).totalSteps, 11, 'Read must not rewrite historical records');

  const initial = await api(lessonEndpoint, { cookie: lastTheory.cookie });
  const scoped = initial.data.sidebar.modules.flatMap(module => module.lessons).find(lesson => lesson.id === lessonId);
  assert.deepEqual([scoped.study.completedAll, scoped.study.availableSteps, scoped.study.allSteps], [8, 9, 11]);
  assert.equal(initial.data.lesson.steps.length, 11);
  assert.equal(initial.data.lesson.steps.filter(step => step.progressEligible).length, 9);
  assert.equal(initial.data.sidebar.modules.flatMap(module => module.lessons).find(lesson => lesson.id === lessonId).completedSteps, 8);

  await api('/api/student/step-complete', { cookie: lastTheory.cookie, body: { stepId: blocked.id, answers: [] }, expected: 422 });
  assert.equal(await db.stepProgress.count({ where: { studentId: lastTheory.id, stepId: blocked.id } }), 0);
  const theoryResult = (await api('/api/student/step-complete', { cookie: lastTheory.cookie, body: { stepId: theory.id } })).data;
  assert.deepEqual([theoryResult.completedSteps, theoryResult.totalSteps, theoryResult.percent, theoryResult.isLessonCompleted], [9, 9, 100, true]);

  const wrong = (await api('/api/code/submit', { cookie: lastCode.cookie,
    body: { stepId: code.id, code: 'print("definitely-wrong-output")' } })).data;
  assert.equal(wrong.status, 'WRONG_ANSWER');
  assert.deepEqual([wrong.lessonProgress.completedSteps, wrong.lessonProgress.totalSteps, wrong.lessonProgress.isCompleted],
    [8, 9, false]);
  const codeResult = (await api('/api/code/submit', { cookie: lastCode.cookie, body: { stepId: code.id, code: code.solutionCode } })).data;
  assert.equal(codeResult.status, 'ACCEPTED');
  const { completedSteps, totalSteps, percent, isCompleted } = codeResult.lessonProgress;
  assert.deepEqual([completedSteps, totalSteps, percent, isCompleted], [9, 9, 100, true]);
  assert.equal(await db.lessonProgress.count({ where: { lessonId, isCompleted: true, studentId: { in: [lastTheory.id, lastCode.id] } } }), 2);

  const course = (await api(catalogEndpoint, { cookie: allDone.cookie })).data.course;
  assert.deepEqual([course.catalogLessonCount, course.completedLessons, course.totalLessons, course.totalPercent], [67, 65, 65, 100]);
  assert.deepEqual([course.study.completedAll, course.study.completedAvailable, course.study.availableSteps, course.study.allSteps], [631, 631, 631, 994]);
  assert.equal(studyPercent(course.study.completedAll, course.study.allSteps), 63.5);
  assert.equal(course.study.unavailableExercises, 363);
  assert.equal(course.study.completedExercises, 438);
  assert.equal(course.modules.flatMap(module => module.lessons).find(lesson => lesson.id === noCredit.id).status, 'UNAVAILABLE');
  const cpp = (await api('/api/course?course=cpp-for-beginners', { cookie: allDone.cookie })).data.course;
  assert.deepEqual([cpp.catalogLessonCount, cpp.totalLessons], [24, 24]);

  const matrix = (await api('/api/teacher/matrix?course=python-lvl-0', { cookie: teacher.cookie })).data;
  const student = matrix.matrix.find(row => row.student.id === allDone.id);
  assert.deepEqual([student.completedLessons, student.totalLessonsCount, student.overallPercent], [65, 65, 100]);
  assert.deepEqual([student.lessons[lessonId].completedSteps, student.lessons[lessonId].totalSteps], [9, 9]);
  assert.deepEqual(student.study, course.study);
  assert.equal(student.lessons[noCredit.id].status, 'UNAVAILABLE');
  const stats = (await api('/api/teacher/stats?course=python-lvl-0', { cookie: teacher.cookie })).data;
  const learner = stats.studentsProgress.find(row => row.id === allDone.id);
  assert.deepEqual([stats.totalLessons, learner.completedLessons, learner.percent, learner.isLagging], [65, 65, 100, false]);
  assert.deepEqual(learner.study, course.study);
  const roster = (await api('/api/teacher/students', { cookie: teacher.cookie })).data;
  assert.equal(roster.students.find(row => row.id === allDone.id).completedLessons, 65);
  const learnerProgress = (await api('/api/student/progress', { cookie: allDone.cookie })).data;
  const pythonWeeks = learnerProgress.weeklyProgress.filter(module => module.courseTitle === course.title);
  assert.equal(pythonWeeks.reduce((sum, week) => sum + week.completedLessons, 0), 65);
  assert.equal(pythonWeeks.reduce((sum, week) => sum + week.study.allSteps, 0), 994);
  assert.equal(pythonWeeks.reduce((sum, week) => sum + week.study.completedAll, 0), 631);
  assert.equal(pythonWeeks.reduce((sum, week) => sum + week.totalLessons, 0), 65);
  const detail = (await api('/api/teacher/students/' + allDone.id, { cookie: teacher.cookie })).data;
  const details = detail.modules.flatMap(module => module.lessons);
  assert.equal(details.find(lesson => lesson.id === noCredit.id).status, 'UNAVAILABLE');
  assert.equal(details.find(lesson => lesson.id === lessonId).completedSteps, 9);
  console.log('Stepik progress regression passed: theory and Python WASI completion, no credit for unavailable steps, 65/65 available lessons, correct teacher views, and unchanged C++ lesson count.');
} finally {
  for (const id of userIds.slice(1)) await db.user.delete({ where: { id } });
  if (groupId) await db.group.delete({ where: { id: groupId } });
  if (userIds[0]) await db.user.delete({ where: { id: userIds[0] } });
  await db.$disconnect();
}
