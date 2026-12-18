// End-to-end regression; must only run on a disposable local database/server.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const url = new URL(process.env.DATABASE_URL);
const origin = new URL(process.env.ILMHONA_TEST_URL ?? 'http://127.0.0.1:3000');
assert(['localhost', '127.0.0.1'].includes(url.hostname) && ['/ilmhona_ci','/rewardsqa'].includes(url.pathname));
assert(['localhost', '127.0.0.1'].includes(origin.hostname));
const db = new PrismaClient();
const suffix = randomBytes(5).toString('hex');
const password = randomBytes(24).toString('hex');
const passwordHash = await bcrypt.hash(password, 8);
const name = (label) => 'revocation-qa-' + label + '-' + suffix;
async function createUser(label, role, groupId) {
  return db.user.create({data:{name:name(label), login:'qa-'+label+'-'+suffix, role, passwordHash, groupId}});
}
async function login(user) {
  const r = await fetch(new URL('/api/auth/login',origin), {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({login:user.login,password})
  });
  assert.equal(r.status,200, 'fixture login');
  const cookie = r.headers.get('set-cookie')?.split(';')[0];
  assert(cookie);
  return cookie;
}
async function request(cookie, path, data, expected=200) {
  const res = await fetch(new URL(path,origin), {
    method: data === undefined ? 'GET' : 'POST',
    headers: {Cookie:cookie, 'Content-Type':'application/json'},
    ...(data === undefined ? {} : {body:JSON.stringify(data)}),
  });
  const json = await res.json();
  assert.equal(res.status,expected, path + ': ' + JSON.stringify(json).slice(0,600));
  return json;
}
try {
  const teacher = await createUser('teacher','TEACHER');
  const outsider = await createUser('other-teacher','TEACHER');
  const group = await db.group.create({data:{name:name('group'),code:name('g'),teacherId:teacher.id}});
  const otherGroup = await db.group.create({data:{name:name('other-group'),code:name('h'),teacherId:outsider.id}});
  const student = await createUser('student','STUDENT',group.id);
  const otherStudent = await createUser('other-student','STUDENT',group.id);
  const course = await db.course.create({data:{title:name('course'),slug:'studio-python-'+suffix,description:'QA',isPublished:true}});
  const module = await db.module.create({data:{courseId:course.id,weekNumber:1,title:'Ввод-вывод данных',description:'QA',orderIndex:0}});
  const lesson = await db.lesson.create({data:{moduleId:module.id,title:'QA lesson',description:'QA',orderIndex:0}});
  const step = await db.lessonStep.create({data:{
    lessonId:lesson.id,title:'Echo QA',content:'Echo the input',orderIndex:0,stepType:'CODE_PRACTICE',
    maxScore:10,rewardPointsOverride:10,timeLimitMs:4000,
    testCases:JSON.stringify([{input:'123',expectedOutput:'123',isHidden:false}]),
  }});
  const assignment = await db.assignment.create({data:{
    title:'Linked homework',description:'QA',moduleId:module.id,lessonId:lesson.id,stepId:step.id,groupId:group.id,maxScore:10,isAutoChecked:true,
  }});
  const tc = await login(teacher), oc = await login(outsider), sc = await login(student), sc2 = await login(otherStudent);
  const key = {studentId_taskKey:{studentId:student.id,taskKey:'step:'+step.id}};
  const stepKey = {studentId_stepId:{studentId:student.id,stepId:step.id}};
  const lessonKey = {studentId_lessonId:{studentId:student.id,lessonId:lesson.id}};
  const submit = (cookie, target={stepId:step.id}) => request(cookie,'/api/code/submit',{...target,code:'print(input())'});
  const review = (cookie, submissionId, action, expected=200, feedback='QA reason') =>
    request(cookie,'/api/teacher/review',{submissionId,action,feedback,grade:action==='revoke'?0:100,status:action==='revoke'?'NEEDS_REVISION':'ACCEPTED'},expected);
  const first = await submit(sc);
  assert.equal(first.status,'ACCEPTED');
  assert.equal(first.rewardGranted,10);
  assert.equal((await db.studentReward.findUniqueOrThrow({where:key})).points,10);
  assert.equal((await db.stepProgress.findUniqueOrThrow({where:stepKey})).isCompleted,true);
  assert.equal((await db.lessonProgress.findUniqueOrThrow({where:lessonKey})).isCompleted,true);
  const unaffected = await submit(sc2);
  assert.equal(unaffected.rewardGranted,10);
  // A transferred learner can have an older submission owned by another group.
  const oldAssignment = await db.assignment.create({data:{
    title:'Historical QA homework',description:'QA',moduleId:module.id,lessonId:lesson.id,
    stepId:step.id,groupId:otherGroup.id,maxScore:10,isAutoChecked:true,
  }});
  const historical = await db.submission.create({data:{
    studentId:student.id,assignmentId:oldAssignment.id,code:'test fixture',
    status:'ACCEPTED',score:10,teacherGrade:88,teacherFeedback:'Existing QA review',
  }});
  await review(sc,first.submissionId,'revoke',403);
  await review(oc,first.submissionId,'revoke',404);
  await review(tc,first.submissionId,'revoke',400,'');
  const revoked = await review(tc,first.submissionId,'revoke');
  assert.equal(revoked.reward.locked,true);
  assert.equal(revoked.reward.revokedPoints,10);
  assert.equal((await db.studentReward.findUniqueOrThrow({where:key})).points,0);
  assert.equal((await db.stepProgress.findUniqueOrThrow({where:stepKey})).isCompleted,false);
  assert.equal((await db.lessonProgress.findUniqueOrThrow({where:lessonKey})).isCompleted,false);
  assert.equal((await db.submission.findUniqueOrThrow({where:{id:first.submissionId}})).status,'NEEDS_REVISION');
  assert.equal((await db.studentReward.findUniqueOrThrow({where:{studentId_taskKey:{studentId:otherStudent.id,taskKey:'step:'+step.id}}})).points,10);
  const prior = await db.submission.findUniqueOrThrow({where:{id:historical.id}});
  assert.deepEqual([prior.status,prior.score,prior.teacherGrade,prior.teacherFeedback],
    ['ACCEPTED',10,88,'Existing QA review'], 'Do not rewrite another group’s homework');
  const page = await request(sc,'/api/course/lesson/'+step.lessonId);
  assert.equal(page.lesson.steps.find(s=>s.id===step.id).rewardRevoked,true);
  const repeated = await submit(sc);
  const linked = await submit(sc,{assignmentId:assignment.id});
  for (const result of [repeated,linked]) {
    assert.equal(result.status,'NEEDS_REVISION');
    assert.equal(result.rewardGranted,0);
    assert.equal(result.score,0);
    assert(result.testResults.every(t=>t.passed));
  }
  assert.equal((await db.studentReward.findUniqueOrThrow({where:key})).points,0);
  assert.equal((await db.stepProgress.findUniqueOrThrow({where:stepKey})).isCompleted,false);
  await review(tc,repeated.submissionId,'review',409);
  await review(sc,repeated.submissionId,'restore',403);
  // Even after reassignment, a different teacher cannot unlock the award.
  await db.user.update({where:{id:student.id},data:{groupId:otherGroup.id}});
  await review(oc,repeated.submissionId,'restore',403);
  await db.user.update({where:{id:student.id},data:{groupId:group.id}});
  const restored = await review(tc,repeated.submissionId,'restore');
  assert.equal(restored.reward.locked,false);
  assert.equal(restored.reward.points,10);
  assert.equal((await db.stepProgress.findUniqueOrThrow({where:stepKey})).isCompleted,true);
  assert.equal((await db.lessonProgress.findUniqueOrThrow({where:lessonKey})).isCompleted,true);
  const homework = await request(sc,'/api/student/assignments');
  assert.equal(homework.assignments.find(a=>a.id===assignment.id).status,'ACCEPTED');
  await review(tc,repeated.submissionId,'restore',403);
  const final = await submit(sc);
  assert.equal(final.status,'ACCEPTED');
  assert.equal(final.rewardGranted,0);
  assert.equal((await db.studentReward.findUniqueOrThrow({where:key})).points,10);
  assert.equal(await db.studentReward.count({where:{studentId:student.id,taskKey:'step:'+step.id}}),1);
  console.log('PASS: revoke, progress reset, repeated and linked submissions, student/other-teacher denial, exact restoration, no double points, isolated student rewards');
} finally {
  await db.$disconnect();
}
