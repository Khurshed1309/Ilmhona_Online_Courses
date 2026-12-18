// Run against a disposable local instance with origin, trusted ingress, closed
// registration, and disabled execution/media set as in the deployment guide.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const origin = new URL(process.env.ILMHONA_TEST_URL);
const database = new URL(process.env.DATABASE_URL);
assert.equal(origin.protocol, 'http:');
assert.equal(origin.hostname, '127.0.0.1');
assert.equal(database.hostname, '127.0.0.1');
assert.equal(database.pathname, '/ilmhona_ci');
assert.equal(process.env.DATABASE_URL, process.env.DATABASE_URL_UNPOOLED);

const db = new PrismaClient();
const tag = randomBytes(6).toString('hex');
const password = randomBytes(24).toString('hex');
const users = [];
const groups = [];
async function call(path, body, headers = {}) {
  return fetch(new URL(path, origin), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(body === undefined ? {} : {'content-type':'application/json'}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
async function create(role, name, groupId) {
  const user = await db.user.create({
    data:{role, name, groupId, login:'guard-'+users.length+'-'+tag, passwordHash:await bcrypt.hash(password,8)},
  });
  users.push(user.id); return user;
}
try {
  const teacher = await create('TEACHER','QA Teacher '+tag);
  for (const key of ['A','B']) {
    groups.push((await db.group.create({data:{name:'QA '+key+' '+tag,code:key+tag,teacherId:teacher.id}})).id);
  }
  const student = await create('STUDENT','QA Own '+tag,groups[0]);
  const foreign = await create('STUDENT','QA Outside '+tag,groups[1]);
  const login = { login: student.login, password };
  const validOrigin = { origin: origin.origin };
  assert.equal((await call('/api/auth/login', login, validOrigin)).status,503,'No trusted address');
  assert.equal((await call('/api/auth/login', login,
    {...validOrigin,'x-ilmhona-client-ip':'invalid'})).status,503,'Invalid trusted address');
  const signedIn = await call('/api/auth/login',login,{...validOrigin,'x-ilmhona-client-ip':'192.0.2.10'});
  assert.equal(signedIn.status,200);
  const cookie = signedIn.headers.getSetCookie()[0]?.split(';')[0];
  assert(cookie);
  assert.equal((await call('/api/auth/register',{login:'closed-'+tag,name:'QA',password},validOrigin)).status,403);
  for (const path of ['/api/code/run','/api/code/submit']) {
    assert.equal((await call(path,{}, {...validOrigin,cookie})).status,503,path);
  }
  assert.equal((await call('/api/auth/logout',{}, {cookie})).status,403,'Cookie write without origin');
  assert.equal((await call('/api/auth/logout',{}, {origin:'https://outside.invalid',cookie})).status,403,'Wrong origin');
  assert.equal((await call('/teacher/groups',{}, {cookie})).status,403,'Forms use the same origin policy');
  assert.equal((await call('/api/student/group',{code:'0'.repeat(5_000)},{...validOrigin,cookie})).status,413);
  assert.equal((await call('/api/student/step-complete',{stepId:'0'.repeat(70_000)},{...validOrigin,cookie})).status,413);
  const teacherLogin = await call('/api/auth/login',{login:teacher.login,password},
    {...validOrigin,'x-ilmhona-client-ip':'192.0.2.20'});
  assert.equal(teacherLogin.status,200);
  const teacherCookie = teacherLogin.headers.getSetCookie()[0]?.split(';')[0];
  assert(teacherCookie);
  assert.equal((await call('/api/teacher/assignments',{title:'QA',moduleId:'fixture',maxScore:1.5},
    {...validOrigin,cookie:teacherCookie})).status,400);
  assert.equal((await call('/api/teacher/review',{feedback:'0'.repeat(50_000)},
    {...validOrigin,cookie:teacherCookie})).status,413);
  const media = JSON.parse(readFileSync(new URL('../src/data/stepik-58852/media-origin.json',import.meta.url),'utf8'));
  assert.equal((await call('/learning-media/'+Object.keys(media)[0])).status,404);
  const board = await call('/student/rating',undefined,{cookie});
  assert.equal(board.status,200);
  assert.match(board.headers.get('cache-control') ?? '', /no-store/);
  const html = await board.text();
  assert(html.includes(student.name));
  assert(!html.includes(foreign.name),'General ranking omits names from other groups');
  assert.equal((await call('/api/auth/logout',{}, {...validOrigin,cookie})).status,200);
  console.log('PASS: enforced origin, trusted ingress, registration and runner switches, body and personal data limits.');
} finally {
  await db.user.deleteMany({where:{id:{in:users.slice(1)}}});
  await db.group.deleteMany({where:{id:{in:groups}}});
  await db.user.deleteMany({where:{id:{in:users.slice(0,1)}}});
  await db.$disconnect();
}
