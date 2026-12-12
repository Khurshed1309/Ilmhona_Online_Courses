// Use a disposable local database initialized with the pre-release schema.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
const url = new URL(process.env.DATABASE_URL);
assert(['localhost', '127.0.0.1'].includes(url.hostname) && url.pathname === '/rewardsqa');
assert.equal(process.env.DATABASE_URL_UNPOOLED, process.env.DATABASE_URL);
const db = new PrismaClient();
const migrate = () => {
  for (const name of ['student-rewards', 'reward-revocation', 'study-groups', 'course-studio'])
    execFileSync(process.execPath, [
      'node_modules/prisma/build/index.js',
      'db',
      'execute',
      '--schema',
      'prisma/schema.prisma',
      '--file',
      'prisma/sql/' + name + '.sql',
    ]);
};
try {
  assert.equal(await db.user.count(), 0, 'Use a fresh test database');
  const queries = [
    `INSERT INTO "User"(id,name,"passwordHash",role,"updatedAt") VALUES ('s','student','synthetic','STUDENT',now()),('t','teacher','synthetic','TEACHER',now())`,
    `INSERT INTO "Group"(id,name,code,"teacherId","updatedAt") VALUES ('g','Group','G','t',now()),('h','Second','H','t',now())`,
    `UPDATE "User" SET "groupId"='g' WHERE id='s'`,
    `INSERT INTO "Course"(id,title,slug,description,"updatedAt") VALUES ('c','Test','test','Test',now())`,
    `INSERT INTO "Module"(id,"courseId","weekNumber",title,description,"orderIndex","updatedAt") VALUES ('m','c',1,'Module','',1,now())`,
    `INSERT INTO "Lesson"(id,"moduleId",title,description,"orderIndex","updatedAt") VALUES ('l','m','Lesson','',1,now())`,
    `INSERT INTO "LessonStep"(id,"lessonId",title,content,"orderIndex","stepType","updatedAt") SELECT id,'l',id,'',1,kind,now() FROM (VALUES ('one','CODE_PRACTICE'),('two','QUIZ'),('three','THEORY'),('four','CODE_PRACTICE')) s(id,kind)`,
    `INSERT INTO "Submission"(id,"studentId","stepId",code,status,"teacherGrade","updatedAt") VALUES ('a','s','one','sample','ACCEPTED',90,now()),('b','s','four','wrong','WRONG_ANSWER',null,now())`,
    `INSERT INTO "StepProgress"(id,"studentId","stepId",score,"isCompleted","completedAt","updatedAt") VALUES ('p','s','two',10,true,now(),now()),('v','s','three',10,true,now(),now())`,
  ];
  for (const q of queries) await db.$executeRawUnsafe(q);
  const tables = [
    'User',
    'Group',
    'Course',
    'Module',
    'Lesson',
    'LessonStep',
    'Submission',
    'StepProgress',
    'LessonProgress',
  ];
  const snapshot = async () =>
    Promise.all(
      tables.map((t) =>
        db.$queryRawUnsafe(
          `SELECT to_jsonb(x)-'archivedAt'-'authorId'-'rewardPointsOverride'-'fullyCorrect'-'lastSeenAt' AS row FROM "${t}" x ORDER BY id`,
        ),
      ),
    );
  const before = await snapshot();
  migrate();
  migrate();
  assert.deepEqual(await snapshot(), before);
  const totals = async () => db.studentReward.aggregate({ _count: true, _sum: { points: true } });
  assert.deepEqual(await totals(), { _count: 2, _sum: { points: 30 } });
  await Promise.all(
    Array.from({ length: 12 }, (_, i) =>
      db.submission.create({
        data: { id: 'race' + i, studentId: 's', stepId: 'four', code: 'concurrent', status: 'ACCEPTED' },
      }),
    ),
  );
  assert.deepEqual(await totals(), { _count: 3, _sum: { points: 50 } });
  await db.user.update({ where: { id: 's' }, data: { groupId: 'h' } });
  await db.group.update({ where: { id: 'g' }, data: { archivedAt: new Date() } });
  await db.lessonStep.update({ where: { id: 'four' }, data: { rewardPointsOverride: 80 } });
  migrate();
  assert.deepEqual(await totals(), { _count: 3, _sum: { points: 50 } });
  assert.equal(await db.stepProgress.count(), 2);
  assert.equal((await db.submission.findUnique({ where: { id: 'a' } })).teacherGrade, 90);
  // Regrading and migration must never revive an annulled reward.
  const key = { studentId_taskKey: { studentId: 's', taskKey: 'step:one' } };
  const original = await db.studentReward.findUniqueOrThrow({ where: key });
  await db.studentReward.update({ where: key, data: {
    points: 0, revokedById: 't', revokedAt: new Date(), revokedPoints: original.points, revocationReason: 'QA',
  } });
  await Promise.all(Array.from({length: 6}, (_, i) => db.submission.create({
    data: { id: 'revoked' + i, studentId: 's', stepId: 'one', code: 'repeat', status: 'ACCEPTED' },
  })));
  migrate();
  const locked = await db.studentReward.findUniqueOrThrow({ where: key });
  assert.equal(locked.points, 0);
  assert.equal(locked.revokedPoints, original.points);
  assert.equal((await totals())._sum.points, 50 - original.points);
  await db.studentReward.update({ where: key, data: { points: locked.revokedPoints, restoredAt: new Date() } });
  assert.equal((await totals())._sum.points, 50);
  assert.equal((await totals())._count, 3);
  console.log(
    'PASS: historical awards, repeat migration, legacy rows and relationships, failed submissions, theory, concurrent credits, frozen points and group transfer',
  );
} finally {
  await db.$disconnect();
}
