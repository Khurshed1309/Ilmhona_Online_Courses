import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const origin = new URL(process.env.ILMHONA_TEST_URL ?? 'http://127.0.0.1:3000');
const database = new URL(process.env.DATABASE_URL);
assert(['localhost', '127.0.0.1'].includes(origin.hostname));
assert(['localhost', '127.0.0.1'].includes(database.hostname) && database.pathname === '/ilmhona_ci');
assert.equal(process.env.DATABASE_URL_UNPOOLED, process.env.DATABASE_URL);

const db = new PrismaClient();
const suffix = randomBytes(5).toString('hex');
const password = randomBytes(24).toString('hex');
const constraint = 'qa_lesson_write_' + suffix;

try {
  const student = await db.user.create({
    data: { id: 'qa-atomic-' + suffix, name: 'Atomic progress QA', login: 'atomic-' + suffix,
      role: 'STUDENT', passwordHash: await bcrypt.hash(password, 8) },
  });
  const course = await db.course.create({
    data: { title: 'Atomic progress QA', slug: 'studio-python-atomic-' + suffix, description: 'QA', isPublished: true },
  });
  const module = await db.module.create({
    data: { courseId: course.id, title: 'QA', description: 'QA', orderIndex: 0, weekNumber: 1 },
  });
  const lesson = await db.lesson.create({
    data: { moduleId: module.id, title: 'QA', description: 'QA', orderIndex: 0 },
  });
  const theory = await db.lessonStep.create({
    data: { lessonId: lesson.id, title: 'Theory', content: 'QA', orderIndex: 0, stepType: 'THEORY' },
  });
  const coding = await db.lessonStep.create({
    data: {
      lessonId: lesson.id, title: 'Code', content: 'QA', orderIndex: 1, stepType: 'CODE_PRACTICE', maxScore: 10,
      testCases: JSON.stringify([{ input: '', expectedOutput: '7', isHidden: false }]),
    },
  });
  const login = await fetch(new URL('/api/auth/login', origin), {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ login: student.login, password }),
  });
  assert.equal(login.status, 200);
  const cookie = login.headers.get('set-cookie')?.split(';')[0];
  assert(cookie);
  const post = (path, payload) => fetch(new URL(path, origin), {
    method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: JSON.stringify(payload),
  });
  const completeTheory = () => post('/api/student/step-complete', { stepId: theory.id });
  const submitCode = () => post('/api/code/submit', { stepId: coding.id, code: 'print(7)' });
  const where = { studentId: student.id };
  const snapshot = () => Promise.all([
    db.stepProgress.count({ where }), db.lessonProgress.count({ where }),
    db.submission.count({ where }), db.studentReward.count({ where }),
  ]);

  // Force the lesson aggregate write to fail for just this synthetic student.
  await db.$executeRawUnsafe(
    `ALTER TABLE "LessonProgress" ADD CONSTRAINT "${constraint}" CHECK ("studentId" <> 'qa-atomic-${suffix}') NOT VALID`,
  );
  try {
    for (const complete of [completeTheory, submitCode]) {
      const result = await complete();
      assert.equal(result.status, 500);
      assert.deepEqual(await snapshot(), [0, 0, 0, 0], 'a failed lesson write must roll back step, submission and reward');
    }
  } finally {
    await db.$executeRawUnsafe(`ALTER TABLE "LessonProgress" DROP CONSTRAINT "${constraint}"`);
  }

  const [theoryResult, codeResult] = await Promise.all([completeTheory(), submitCode()]);
  assert.equal(theoryResult.status, 200);
  assert.equal(codeResult.status, 200);
  assert.equal((await codeResult.json()).status, 'ACCEPTED');
  const aggregate = await db.lessonProgress.findFirstOrThrow({ where: { ...where, lessonId: lesson.id } });
  assert.equal(aggregate.completedSteps, 2);
  assert.equal(aggregate.percent, 100);
  assert.equal(aggregate.isCompleted, true);
  assert.deepEqual(await snapshot(), [2, 1, 1, 1]);
  console.log('PASS: atomic rollback for theory and code; concurrent retries produce one complete lesson');
} finally {
  await db.$disconnect();
}
