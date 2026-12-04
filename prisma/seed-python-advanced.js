const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { gunzipSync } = require('node:zlib');

const interactionRecord = require('../scripts/stepik-interactions.cjs');
const { normalizeHtml, heading, originalTests } = require('../scripts/stepik-html.cjs');
const { mediaKey, mediaHref } = require('../scripts/course-media.cjs');

const data = join(__dirname, '../src/data/stepik-68343');
const courseId = 'stepik-68343-course';
const slug = 'python-advanced';
const sourceUrl = 'https://stepik.org/course/68343/syllabus';
const guide = require('../src/data/stepik-68343/editorial-guide.json');
const types = {
  text: 'THEORY', video: 'VIDEO', code: 'CODE_PRACTICE', choice: 'STEPIK_CHOICE', number: 'STEPIK_NUMBER',
  string: 'STEPIK_STRING', matching: 'STEPIK_MATCHING', 'fill-blanks': 'STEPIK_FILL_BLANKS',
  sorting: 'STEPIK_SORTING', table: 'STEPIK_TABLE',
};
const index = rows => new Map(rows.map(row => [row.id, row]));
const identity = (type, id) => `stepik-68343-${type}-${id}`;

function buildAdvancedRevision() {
  const archive = readFileSync(join(data, 'source.json.gz'));
  assert.equal(createHash('sha256').update(archive).digest('hex'), '252c906c14743c9dda0ed7c2679981512be6cd8fdd728528f6491ef0215b31df', 'Контрольная сумма выгрузки');
  const source = JSON.parse(gunzipSync(archive));
  const codeGraders = require('../src/data/stepik-68343/code-graders.json');
  const interactiveGraders = require('../src/data/stepik-68343/interactions.json');
  assert.equal(source.course.id, 68343);
  assert.ok(source.course.is_public && !source.course.is_paid);

  const units = index(source.units);
  const lessonsById = index(source.lessons);
  const stepsById = index(source.steps);
  const publicLessons = index(source.lessons.filter(lesson => lesson.is_public && lesson.steps.some(id => stepsById.has(id))));
  const modules = [], lessons = [], steps = [], inventory = [];
  const media = {};
  const resolveMedia = (url, kind) => {
    const key = mediaKey(url, kind);
    if (key) media[key] = { url, kind };
    return mediaHref(url, kind);
  };

  for (const section of source.sections) {
    const moduleId = identity('section', section.id);
    modules.push({
      id: moduleId, courseId, title: section.title, weekNumber: section.position,
      orderIndex: section.position - 1, description: section.is_exam ? 'Итоговая работа' : '',
    });

    for (const unitId of section.units) {
      const unit = units.get(unitId);
      const lesson = unit && lessonsById.get(unit.lesson);
      assert.ok(unit && lesson && unit.section === section.id, 'Некорректная структура урока');
      const lessonId = identity('lesson', lesson.id);
      const lessonUrl = `https://stepik.org/lesson/${lesson.id}`;
      if (!publicLessons.has(lesson.id)) {
        inventory.push({ lessonId: lesson.id, unitId, url: lessonUrl, state: 'lesson-unavailable' });
      } else {
        lessons.push({
          id: lessonId, moduleId, title: lesson.title, description: '',
          orderIndex: unit.position - 1,
          estimatedMinutes: Math.max(1, Math.round((lesson.time_to_complete || 1800) / 60)),
        });
      }

      for (const [position, stepId] of lesson.steps.entries()) {
        const url = lessonUrl + '/step/' + (position + 1);
        const original = publicLessons.has(lesson.id) ? stepsById.get(stepId) : undefined;
        if (!original) {
          inventory.push({ lessonId: lesson.id, stepId, url, state: 'step-unavailable' });
          continue;
        }

        const { block } = original;
        assert.equal(original.position, position + 1);
        assert.equal(original.lesson, lesson.id);
        const kind = block.name;
        const isCode = kind === 'code';
        const reading = kind === 'text' || kind === 'video';
        const code = isCode && codeGraders[stepId];
        const authored = !isCode && interactiveGraders[stepId];
        const interaction = authored && interactionRecord(kind, block.options?.is_multiple_choice, authored);
        const tests = isCode ? originalTests(block) : [];
        const openTests = tests.length;
        if (code) tests.push(...code.tests.map(([input, expectedOutput]) => ({ input, expectedOutput, isHidden: true, origin: 'ilmhona' })));
        const grading = code || interaction?.accepted?.length ? 'verified' : isCode && openTests > 0 ? 'examples' : 'unavailable';
        let video = null;
        if (kind === 'video') {
          const mp4 = (block.video?.urls ?? []).toSorted((a,b) => Number(b.quality) - Number(a.quality));
          for (const entry of mp4) {
            if (typeof entry.url !== 'string') continue;
            video = resolveMedia(entry.url, 'video');
            if (video) break;
          }
        }
        const missing = reading ? [] : code || interaction?.accepted?.length ? []
          : isCode ? ['Проверенное решение и набор предельных тестов'] : ['Оригинальные варианты ответа и проверенный ключ'];
        const replacement = guide[stepId];
        const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
        const originalHtml = replacement ? `<h2>${escape(replacement[0])}</h2><p>${escape(replacement[1])}</p>` : block.text ?? '';
        const { html } = normalizeHtml(originalHtml, url, publicLessons, {
          courseId: 68343, courseSlug: slug, resolveMedia, mediaEditorial: {},
        });
        const content = html + (replacement || (kind === 'video' && !video)
          ? `<p><a href="${url}">Открыть исходный шаг на Stepik</a></p>` : '');
        const metadata = {
          sourceId: stepId, sourceUrl: url, kind, grading, missing, video,
          ...(code || interaction?.accepted?.length ? { gradingOrigin: 'ilmhona' } : {}),
          ...(replacement ? { materialOrigin: 'ilmhona' } : {}),
          ...(interaction || {}),
        };
        const version = ['python3.12', 'python3.10', 'python3'].find(key => typeof block.options?.code_templates?.[key] === 'string');
        steps.push({
          id: identity('step', stepId), lessonId, orderIndex: position,
          stepType: types[kind] ?? 'STEPIK_UNSUPPORTED',
          title: heading(html, lesson.title + ' · ' + (position + 1)), content,
          starterCode: isCode ? block.options?.code_templates?.[version] ?? '' : null,
          solutionCode: code?.solution ?? null, quizData: JSON.stringify(metadata),
          testCases: isCode ? JSON.stringify(tests) : null,
          maxScore: reading ? 0 : (original.worth ?? 1),
          timeLimitMs: code?.timeLimitMs ?? 2500,
        });
        inventory.push({ lessonId: lesson.id, stepId, url, kind, openTests, state: kind === 'video' && !video
          ? 'external-video' : reading ? 'material' : grading === 'verified' ? 'verified' : grading === 'examples' ? 'examples-only' : 'needs-grading',
          ...(missing.length ? { missing } : {}),
        });
      }
    }
  }
  assert.equal(new Set(steps.map(step => step.id)).size, steps.length, 'Дубли шагов');
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, lessons.length, 'Дубли уроков');
  return { modules, lessons, steps, inventory, media };
}

function assertPreviewDatabase(environment) {
  assert.equal(environment.ILMHONA_ADVANCED_PREVIEW, '1', 'Импорт доступен только на тестовом стенде');
  const url = new URL(environment.DATABASE_URL);
  assert.ok(['postgresql:', 'postgres:'].includes(url.protocol));
  assert.equal(url.pathname, '/ilmhona_advanced_preview', 'Нужна выделенная БД ilmhona_advanced_preview');
  if (environment.DATABASE_URL_UNPOOLED) {
    assert.equal(new URL(environment.DATABASE_URL_UNPOOLED).pathname, url.pathname, 'Прямое подключение должно указывать на ту же тестовую БД');
  }
}

async function seedAdvanced(prisma) {
  assertPreviewDatabase(process.env);
  const revision = buildAdvancedRevision();
  await prisma.$transaction(async db => {
    await db.$queryRaw`SELECT pg_advisory_xact_lock(714128410362683043)::text`;
    const values = {
      slug, title: 'Python: продвинутый уровень', level: 'Продвинутый',
      description: 'Вложенные списки, матрицы, множества, словари и модули Python. Адаптация курса BEEGEEK.',
      duration: revision.lessons.length + ' уроков', isPublished: false, isStudyPublished: true,
    };
    await db.course.upsert({ where: { id: courseId }, create: { id: courseId, ...values }, update: values });
    for (const [model, rows] of [[db.module, revision.modules], [db.lesson, revision.lessons], [db.lessonStep, revision.steps]]) {
      const existing = index(await model.findMany({ where: { id: { in: rows.map(row => row.id) } } }));
      const missing = rows.filter(row => !existing.has(row.id));
      for (let offset = 0; offset < missing.length; offset += 100) {
        await model.createMany({ data: missing.slice(offset, offset + 100) });
      }
      for (const { id, ...values } of rows) {
        if (existing.has(id) && Object.entries(values).some(([key, value]) => existing.get(id)[key] !== value)) {
          await model.update({ where: { id }, data: values });
        }
      }
    }
  }, { timeout: 180_000 });
  return revision;
}

if (require.main === module) {
  const [action, ...args] = process.argv.slice(2);
  if (action === '--preview') {
    assertPreviewDatabase(process.env);
    const { PrismaClient } = require('@prisma/client');
    const database = new PrismaClient();
    seedAdvanced(database).then(revision => console.log(`${revision.lessons.length} уроков, ${revision.steps.length} шагов импортировано`))
      .catch(error => { console.error(error); process.exitCode = 1; })
      .finally(() => database.$disconnect());
  } else {
    assert.equal(action, '--audit');
    const { modules, lessons, steps, inventory, media } = buildAdvancedRevision();
    const [inventoryPath, mediaPath] = args;
    const summary = { modules: modules.length, importedLessons: lessons.length, importedSteps: steps.length,
      states: inventory.reduce((counts, entry) => ({ ...counts, [entry.state]: (counts[entry.state] ?? 0) + 1 }), {}) };
    if (inventoryPath) writeFileSync(inventoryPath, JSON.stringify({ sourceUrl, summary, inventory }, null, 2) + '\n');
    if (mediaPath) writeFileSync(mediaPath, JSON.stringify(media, null, 2) + '\n');
    console.log(summary);
  }
}

module.exports = { buildAdvancedRevision, seedAdvanced, assertPreviewDatabase };
