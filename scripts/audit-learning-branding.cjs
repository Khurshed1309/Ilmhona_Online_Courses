const assert = require('node:assert/strict');
const { parseDocument } = require('htmlparser2');
const { textContent } = require('domutils');
const { buildRevision, courseId } = require('../prisma/seed-stepik.js');
const { lessonHref, storedLessonId, lessonStepHref, storedStepId, publicStepId } = require('../src/lib/lesson-address.cjs');
const { mediaKey } = require('./course-media.cjs');
const media = require('../src/data/stepik-58852/media-origin.json');
const platformCopy = require('../src/data/stepik-58852/platform-copy.json');
const { legacyCredit } = require('../src/data/python-course/materials-credit.cjs');
const courseGuide = require('../src/data/stepik-58852/course-guide.json');

const brand = /stepi[ck]|ст[еэ]пик/iu;

function hasBrand(value) {
  if (typeof value !== 'string') return false;
  for (let i = 0; i < 2; i++) {
    try {
      const decoded = decodeURIComponent(value);
      if (decoded === value) break;
      value = decoded;
    } catch {
      value = value.replace(/%([a-f\d]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
    }
  }
  return brand.test(value.normalize('NFKC').replace(/[\p{Cf}\u00ad]/gu, ''));
}

function auditLearningRows(revision) {
  const failures = [];
  const usedMedia = new Set();
  const check = (id, field, text) => {
    if (hasBrand(text)) failures.push([id, field]);
  };
  function checkUrl(id, key, value) {
    check(id, key, value);
    if (value.startsWith('/learning-media/')) {
      const asset = value.slice('/learning-media/'.length);
      if (!Object.hasOwn(media, asset)) failures.push([id, 'media mapping']);
      usedMedia.add(asset);
    }
  }
  for (const row of [...revision.modules, ...revision.lessons]) {
    check(row.id, 'title', row.title);
    check(row.id, 'description', row.description);
  }
  for (const row of revision.lessons) {
    const href = lessonHref(row.id);
    check(row.id, 'public address', href);
    assert.equal(storedLessonId(decodeURIComponent(href.split('/').at(-1))), row.id);
  }

  const obsoleteGuide = /форум решений|как отсортировать комментарии|как прикрепить изображение|как найти user id|достижения курсов поколения|как поменять версию языка|магазин мерча|поколени[ея] python/iu;
  for (const step of revision.steps) {
    const copy = platformCopy[step.id.split('-').at(-1)];
    if (copy) {
      assert.equal(step.title, copy.title, step.id + ' guidance title');
      const actual = textContent(parseDocument(step.content));
      assert(actual.includes(copy.title), step.id + ' heading');
      assert(!obsoleteGuide.test(step.title + ' ' + actual), step.id + ' old platform instructions');
    }
    const href = lessonStepHref(step.lessonId, step.id);
    check(step.id, 'public step address', href);
    assert.equal(storedStepId(publicStepId(step.id)), step.id);
    const data = JSON.parse(step.quizData ?? '{}');
    const html = parseDocument(step.content);
    check(step.id, 'HTML text', textContent(html));
    function visit(node) {
      for (const [key, value] of Object.entries(node.attribs ?? {})) checkUrl(step.id, key, value);
      for (const child of node.children ?? []) visit(child);
    }
    visit(html);
    for (const [key, value] of Object.entries({
      title: step.title,
      starter: step.starterCode,
      solution: step.solutionCode,
      interaction: JSON.stringify(Array.isArray(data) ? data : data.interaction ?? data.questions ?? null),
      accepted: JSON.stringify(data.accepted ?? null),
      missing: JSON.stringify(data.missing ?? null),
    })) check(step.id, key, value);
    if (data.video) checkUrl(step.id, 'video', data.video);
    const tests = JSON.parse(step.testCases ?? '[]');
    check(step.id, 'test content', JSON.stringify(tests, (key, value) => key === 'origin' ? undefined : value));
    // Source course URLs in archive/provenance fields, DB identifiers and grading enums
    // are retained for attribution, reproducibility and a stable link to saved work.
  }
  assert.deepEqual(failures, [], 'Unexpected branded output');
  return usedMedia;
}

async function auditRoutes(origin, revision) {
  const base = new URL(origin);
  assert(['localhost', '127.0.0.1'].includes(base.hostname), 'Route audit for the isolated local installation');
  let count = 0;
  const examModules = new Set(revision.modules.filter(module => module.description === 'Проверочная работа').map(module => module.id));
  const examLessons = new Set(revision.lessons.filter(lesson => examModules.has(lesson.moduleId)).map(lesson => lesson.id));
  assert.equal(examModules.size, 6);
  for (const lesson of revision.lessons.filter(lesson => lesson.orderIndex >= 0)) {
    const href = lessonHref(lesson.id);
    const old = await fetch(new URL('/student/lesson/' + lesson.id + '?step=2', base), { redirect: 'manual' });
    assert.equal(old.status, 308, lesson.id);
    assert.equal(new URL(old.headers.get('location'), base).pathname, href);
    assert.equal(new URL(old.headers.get('location'), base).search, '?step=2');
    await old.body?.cancel();
    const response = await fetch(new URL(href.replace('/student/', '/api/course/'), base));
    const { lesson: live, exam } = await response.json();
    if (examLessons.has(lesson.id)) {
      assert.equal(response.status, 401, href);
      assert.equal(live, undefined);
      assert.equal(exam.state, 'sign_in');
      continue;
    }
    assert.equal(response.status, 200, href);
    assert.equal(live.id, lesson.id);
    assert(!hasBrand(live.title) && !hasBrand(live.description));
    for (const step of live.steps) {
      assert.equal(Object.hasOwn(step.stepik ?? {}, 'sourceUrl'), false, step.id);
      assert(!hasBrand(textContent(parseDocument(step.content))));
      count++;
    }
  }
  assert.equal(count, revision.steps.filter(step => step.orderIndex >= 0 && !examLessons.has(step.lessonId)).length);
  for (const lesson of revision.lessons.filter(row => row.orderIndex < 0)) {
    const response = await fetch(new URL(lessonHref(lesson.id).replace('/student/', '/api/course/'), base));
    assert.equal(response.status, 404, 'Archived introduction must not be accessible');
    await response.body?.cancel();
  }
  const catalog = await (await fetch(new URL('/api/course?course=python-practice', base))).json();
  const intro = catalog.course.modules.find(module => module.id.endsWith('-' + courseGuide.sectionId));
  assert.equal(intro.lessons.length, 1);
  assert.equal(intro.lessons[0].stepsCount, 6);
  for (const item of courseGuide.steps.filter(item => item.image)) {
    const response = await fetch(new URL('/guide/' + item.image, base));
    assert(response.ok && response.headers.get('content-type')?.includes('image/jpeg'), item.image + ' must be served');
    assert((await response.arrayBuffer()).byteLength > 1000, item.image + ' must not be empty');
  }
  assert.equal(catalog.course.catalogLessonCount, 64);
  const legacy = await fetch(new URL('/student/course/stepik-attribution', base), { redirect: 'manual' });
  assert.equal(new URL(legacy.headers.get('location'), base).pathname, '/student/course/materials');
  await legacy.body?.cancel();
  const attribution = await fetch(new URL('/student/course/materials', base));
  const html = await attribution.text();
  assert(attribution.ok && /BEEGEEK/.test(html) && /creativecommons.org\/licenses\/by-sa\/4.0/.test(html));
  console.log(revision.lessons.filter(lesson => lesson.orderIndex >= 0).length, 'old→public lesson redirects and', count, 'delivered steps');
}

async function main() {
  const revision = buildRevision();
  assert.equal(revision.steps.length, 994);
  assert.equal(revision.steps.filter(step => step.orderIndex >= 0).length, 967);
  assert.equal(revision.lessons.filter(lesson => lesson.orderIndex >= 0).length, 64);
  const guide = revision.steps.filter(step => step.lessonId.endsWith('-' + courseGuide.lessonId) && step.orderIndex >= 0).sort((a,b) => a.orderIndex-b.orderIndex);
  assert.deepEqual(guide.map(step => step.id), courseGuide.steps.map(step => 'stepik-58852-step-' + step.id));
  const { readFileSync } = require('node:fs');
  const { join } = require('node:path');
  for (const [index, row] of guide.entries()) {
    const image = courseGuide.steps[index].image;
    if (!image) {
      assert(!row.content.includes('/guide/'), row.id + ' must not reference a missing screenshot');
      continue;
    }
    assert(row.content.includes('/guide/' + image), row.id);
    const bytes = readFileSync(join(__dirname, '..', 'public', 'guide', image));
    assert(bytes.length > 1000 && bytes[0] === 255 && bytes[1] === 216 &&
      bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217, image + ' must be a complete JPEG');
  }
  assert.equal(revision.audit.reduce((sum, step) => sum + step.structuredSamples, 0), 705);
  for (const [key, { url, kind }] of Object.entries(media)) assert.equal(mediaKey(url, kind), key);
  assert(hasBrand('https://%73tepik.org/'));
  assert(hasBrand('стэ\u200bпик'));
  const assets = auditLearningRows(revision);
  if (process.argv.includes('--database')) {
    const { PrismaClient } = require('@prisma/client');
    const db = new PrismaClient();
    try {
      const courses = await db.course.findMany({
        where: { OR: [{ isPublished: true }, { isStudyPublished: true }] },
        include: { modules: { include: { lessons: { include: { steps: { where: { orderIndex: { gte: 0 } } } } } } } },
      });
      const python = courses.find(course => course.id === courseId);
      assert(python, 'The updated Python course must be published');
      for (const course of courses) {
        assert(!hasBrand(course.title) && !hasBrand(course.description));
        const lessons = course.modules.flatMap(module => module.lessons);
        const steps = lessons.flatMap(lesson => lesson.steps);
        if (course === python) {
          assert.equal(steps.length, 967);
          assert.equal(lessons.filter(lesson => lesson.orderIndex >= 0).length, 64);
          assert.equal(await db.lessonStep.count({ where: { lesson: { module: { courseId } } } }), 994);
          const expected = new Map(revision.steps.map(row => [row.id, row]));
          for (const step of steps) {
            const row = expected.get(step.id);
            assert(row, step.id);
            for (const key of ['content', 'title', 'starterCode', 'solutionCode', 'testCases', 'quizData']) {
              assert.equal(step[key], row[key], step.id + ' ' + key);
            }
          }
        }
        // The original Python course keeps its existing attribution on upgrade.
        const auditedSteps = course.slug === 'python-lvl-0'
          ? steps.map(step => ({ ...step, content: step.content.replace(legacyCredit, '') }))
          : steps;
        auditLearningRows({ modules: course.modules, lessons, steps: auditedSteps });
        console.log(course.slug, lessons.length, 'lessons;', steps.length, 'stored steps');
      }
    } finally { await db.$disconnect(); }
  }
  if (process.env.BRANDING_AUDIT_ORIGIN) await auditRoutes(process.env.BRANDING_AUDIT_ORIGIN, revision);
  console.log(revision.steps.length, 'steps;', assets.size, 'neutral media addresses. No unexpected branding.');
}

if (require.main === module) main().catch(error => { console.error(error); process.exitCode = 1; });
module.exports = { auditLearningRows, hasBrand };
