const { publicTextFixtures } = require('./stepik-file-fixtures.cjs');
const { fixtureSize } = require('./python-fixtures.cjs');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { gunzipSync } = require('node:zlib');

const interactionRecord = require('./stepik-interactions.cjs');
const { normalizeHtml, heading, originalTests } = require('./stepik-html.cjs');
const { mediaKey, mediaHref } = require('./course-media.cjs');

const types = {
  text: 'THEORY', video: 'VIDEO', code: 'CODE_PRACTICE', choice: 'STEPIK_CHOICE', number: 'STEPIK_NUMBER',
  string: 'STEPIK_STRING', matching: 'STEPIK_MATCHING', 'fill-blanks': 'STEPIK_FILL_BLANKS',
  sorting: 'STEPIK_SORTING', table: 'STEPIK_TABLE',
};
function index(rows) {
  assert.ok(Array.isArray(rows), 'Expected a list of source records');
  const items = new Map();
  for (const row of rows) {
    assert.ok(Number.isSafeInteger(row?.id) && row.id > 0, 'Invalid source ID');
    assert.ok(!items.has(row.id), 'Duplicate source ID: ' + row.id);
    items.set(row.id, row);
  }
  return items;
}

// Preserve the source revision and lesson/step identities when an introductory
// module is removed from the learner-facing preview curriculum.
function planModuleArchive(config, revision, archivedModuleIds = []) {
  const archived = new Set(archivedModuleIds);
  if (!archived.size) return { modules: revision.modules, visibleLessons: revision.lessons.length, archive: null };
  assert.equal(revision.modules.filter(module => archived.has(module.id)).length, archived.size, 'Unknown archived module');
  assert.ok(archived.size < revision.modules.length, 'Cannot archive the entire course');
  const archiveId = `stepik-${config.id}-intro-archive`;
  const archivedLessons = revision.lessons.filter(lesson => archived.has(lesson.moduleId)).length;
  let activeIndex = 0;
  const modules = revision.modules.map(module => archived.has(module.id)
    ? { ...module, courseId: archiveId }
    : { ...module, orderIndex: activeIndex, weekNumber: ++activeIndex });
  return {
    modules, visibleLessons: revision.lessons.length - archivedLessons,
    archive: {
      id: archiveId, slug: `stepik-python-${config.id}-intro-archive`,
      title: config.title + ' — архив вводного раздела',
      description: 'Вводные материалы сохранены в неопубликованном архиве.',
      level: config.level || 'Python', duration: archivedLessons + ' уроков',
      isPublished: false, isStudyPublished: false,
    },
  };
}

async function importRevision(prisma, config, revision, publishPreview = false, archivedModuleIds = []) {
  const id = `stepik-${config.id}-course`;
  const layout = planModuleArchive(config, revision, archivedModuleIds);
  if (layout.archive) assertPreviewDatabase(process.env);
  await prisma.$transaction(async db => {
    await db.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))::text`;
    const values = {
      slug: config.slug, title: config.title, level: config.level || 'Python',
      description: config.description + (config.id === 68343 ? '' : ` Источник и авторство: ${config.attribution}. ${config.license}.`), duration: layout.visibleLessons + ' уроков',
    };
    await db.course.upsert({ where: { id }, create: { id, ...values, isPublished: false, isStudyPublished: publishPreview },
      update: { ...values, ...(publishPreview ? { isStudyPublished: true } : {}) } });
    if (layout.archive) {
      const { id: archiveId, ...values } = layout.archive;
      await db.course.upsert({ where: { id: archiveId }, create: layout.archive, update: values });
    }
    for (const [model, rows] of [[db.module, layout.modules], [db.lesson, revision.lessons], [db.lessonStep, revision.steps]]) {
      for (let offset = 0; offset < rows.length; offset += 100) {
        const batch = rows.slice(offset, offset + 100);
        const existing = indexImported(await model.findMany({ where: { id: { in: batch.map(row => row.id) } } }));
        const missing = batch.filter(row => !existing.has(row.id));
        if (missing.length) await model.createMany({ data: missing });
        for (const { id, ...values } of batch) {
          if ('quizData' in values && existing.has(id)) {
            const previous = JSON.parse(existing.get(id).quizData ?? '{}') ?? {};
            const next = JSON.parse(values.quizData ?? '{}') ?? {};
            if (previous.captureDigest) assert.equal(next.captureDigest, previous.captureDigest, 'Browser capture changed; reconcile source positions before updating learner progress');
            assert.ok(!previous.privateGrading || next.privateGrading, 'Отсутствует закрытый банк для ранее проверяемого шага ' + id);
          }
          if (existing.has(id) && Object.entries(values).some(([key, value]) => existing.get(id)[key] !== value)) {
            await model.update({ where: { id }, data: values });
          }
        }
      }
    }
  }, { timeout: 180_000 });
  return revision;
}

const indexImported = rows => new Map(rows.map(row => [row.id, row]));

function buildRevision(config, directory, overlays = {}) {
  assert.ok(Number.isSafeInteger(config.id) && config.id > 0, 'Invalid course ID');
  assert.ok(config.id !== 58852, 'Use the existing curated Python Level 0 importer');
  assert.ok(config.slug === 'python-advanced' && config.id === 68343 || config.slug === `stepik-python-${config.id}`, 'Invalid course slug');
  assert.ok(config.title && config.description && config.attribution && config.license === 'CC BY-SA 4.0', 'Record license review and attribution in the course configuration');
  const courseId = `stepik-${config.id}-course`;
  const identity = (type, id) => `stepik-${config.id}-${type}-${id}`;
  const archive = readFileSync(join(directory, 'source.json.gz'));
  assert.equal(createHash('sha256').update(archive).digest('hex'), config.archiveDigest, 'Контрольная сумма выгрузки');
  const source = JSON.parse(gunzipSync(archive));
  assert.equal(source.course.id, config.id);
  assert.ok(source.course.is_public === true && source.course.is_paid === false);
  const { codeGraders = {}, interactiveGraders = {}, guide = {}, privateStepIds = new Set(), adaptLesson = text => text } = overlays;
  const sections = index(source.sections);

  const units = index(source.units);
  const lessonsById = index(source.lessons);
  const stepsById = index(source.steps);
  const publicLessons = index(source.lessons.filter(lesson => lesson.is_public && lesson.steps.some(id => stepsById.has(id))));
  const modules = [], lessons = [], steps = [], inventory = [];
  const media = {};
  const resolveMedia = (url, kind) => {
    const key = mediaKey(url, kind);
    if (key) media[key] = { url, kind };
    return key ? config.bundledMedia ? mediaHref(url, kind) : url : null;
  };

  for (const sectionId of source.course.sections) {
    const section = sections.get(sectionId);
    if (!section) {
      inventory.push({ sectionId, state: 'section-unavailable' });
      continue;
    }
    const moduleId = identity('section', section.id);
    modules.push({
      id: moduleId, courseId, title: section.title, weekNumber: section.position,
      orderIndex: section.position - 1, description: section.is_exam ? 'Итоговая работа' : '',
    });

    for (const unitId of section.units) {
      const unit = units.get(unitId);
      const lesson = unit && lessonsById.get(unit.lesson);
      if (!unit || !lesson) {
        inventory.push({ unitId, lessonId: unit?.lesson, state: 'lesson-unavailable' });
        continue;
      }
      assert.equal(unit.section, section.id, 'Некорректная структура урока');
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
        assert.ok(block && typeof block.name === 'string', 'Invalid source step: ' + stepId);
        assert.equal(original.position, position + 1);
        assert.equal(original.lesson, lesson.id);
        const kind = block.name;
        const isCode = kind === 'code';
        const reading = kind === 'text' || kind === 'video';
        const code = isCode && codeGraders[stepId];
        const authored = !isCode && interactiveGraders[stepId];
        const interaction = authored && interactionRecord(kind, block.options?.is_multiple_choice, authored);
        const survey = authored?.survey === true;
        if (survey) {
          assert.equal(kind, 'choice');
          assert.equal(interaction.accepted.length, 0);
        }
        const verified = Boolean(code || survey || interaction?.accepted?.length);
        const tests = isCode ? originalTests(block) : [];
        const openTests = tests.length;
        if (code?.sampleAssignments) {
          assert.ok(tests.every(test => test.input.trim() === ''), 'Starter setup conflicts with existing sample inputs');
          tests.forEach(test => { test.input = code.sampleAssignments; });
        }
        if (code?.outputProperty === 'bingo') {
          for (const test of tests) {
            if (test.input.startsWith('for row in generate_bingo():')) test.input = 'print(generate_bingo())';
          }
        }
        if (code?.outputProperty === 'secret-friend') {
          for (const test of tests) {
            if (test.input.includes('for name, friend in get_secret_friend(students).items():')) {
              test.input = test.input.split('for name, friend in get_secret_friend(students).items():')[0] + 'print(get_secret_friend(students))';
            }
          }
        }
        if (code?.useLessonFiles) {
          const files = publicTextFixtures(block.text);
          for (const test of tests) {
            const name = test.input.trim();
            if (code.functionName) {
              const listed = filename => test.input.includes("'" + filename + "'") || test.input.includes('"' + filename + '"');
              test.fixtures = [...files].flatMap(([filename, content]) => {
                if (listed(filename)) return [{ name: filename, content }];
                const alias = filename.replace(/\.(txt|csv)\.\1$/, '.$1');
                return alias !== filename && !files.has(alias) && listed(alias) ? [{ name: alias, content }] : [];
              });
            } else {
              const names = code.fixedLessonFiles ?? name.split('\n').map(line => line.trim()).filter(line => files.has(line));
              test.fixtures = names.map(filename => ({
                name: filename,
                content: code.trimFixtureBlankLine?.includes(filename)
                  ? files.get(filename)?.replace(/\n\n$/, '\n')
                  : files.get(filename),
              }));
            }
            assert.ok(test.fixtures.length, 'Не найден открытый учебный файл для шага ' + stepId);
            fixtureSize(test.fixtures);
          }
        }
        if (code) {
          tests.push(...code.tests.map(([input, expectedOutput, fixtures]) => ({ input, expectedOutput, isHidden: true, origin: 'ilmhona', ...(fixtures ? { fixtures } : {}) })));
          if (code.functionName) tests.forEach(test => { test.functionName = code.functionName; });
          if (code.seededSampling) tests.forEach(test => Object.assign(test,{ seededSampling: true, samplingTolerance: code.samplingTolerance }));
          if (code.outputProperty) tests.forEach(test => { test.outputProperty = code.outputProperty; });
          if (code.sampleAssignments) tests.forEach(test => { test.sampleAssignments = code.sampleAssignments; });
          if (code.resultFile) tests.forEach(test => { test.resultFile = code.resultFile; });
          if (code.exerciseVariables) tests.forEach(test => { test.exerciseVariables = code.exerciseVariables; });
          if (code.comparison) tests.forEach(test => Object.assign(test, code.comparison));
          if (code.completeInputDomain) {
            const present = new Set(tests.map(test => test.input));
            assert.equal(present.size, code.completeInputDomain.length);
            assert.ok(code.completeInputDomain.every(input => present.has(input)), 'Finite input domain does not match the test cases');
          }
          assert.ok(tests.length <= 128, 'Слишком много тестов для шага ' + stepId);
        }
        const grading = verified ? 'verified' : isCode && openTests > 0 ? 'examples' : 'unavailable';
        let video = null;
        if (kind === 'video') {
          const mp4 = (block.video?.urls ?? []).toSorted((a,b) => Number(b.quality) - Number(a.quality));
          for (const entry of mp4) {
            if (typeof entry.url !== 'string') continue;
            video = resolveMedia(entry.url, 'video');
            if (video) break;
          }
        }
        const missing = reading || verified ? []
          : isCode ? ['Проверенное решение и набор предельных тестов'] : ['Оригинальные варианты ответа и проверенный ключ'];
        const replacement = guide[stepId];
        const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
        const originalHtml = replacement ? `<h2>${escape(replacement[0])}</h2><p>${escape(replacement[1])}</p>` : block.text ?? '';
        const { html } = normalizeHtml(adaptLesson(originalHtml, stepId), url, publicLessons, {
          courseId: config.id, courseSlug: config.slug, resolveMedia, mediaEditorial: {},
        });
        const content = html + (kind === 'video' && !video
          ? '<p>Видео пока недоступно в Ilmhona.</p>' : '');
        const metadata = {
          sourceId: stepId, sourceUrl: url, kind, grading, missing, video,
          ...(survey ? { survey: true } : {}),
          ...(code || interaction?.accepted?.length ? { gradingOrigin: 'ilmhona' } : {}),
          ...(replacement || authored?.adapted ? { materialOrigin: 'ilmhona' } : {}),
          ...(privateStepIds.has(stepId) ? { privateGrading: true } : {}),
          ...(interaction || {}),
        };
        const version = ['python3.12', 'python3.10', 'python3'].find(key => typeof block.options?.code_templates?.[key] === 'string');
        steps.push({
          id: identity('step', stepId), lessonId, orderIndex: position,
          stepType: Object.hasOwn(types, kind) ? types[kind] : 'STEPIK_UNSUPPORTED',
          title: heading(html, lesson.title + ' · ' + (position + 1)), content,
          starterCode: isCode ? block.options?.code_templates?.[version] ?? '' : null,
          solutionCode: code?.solution ?? null, quizData: JSON.stringify(metadata),
          testCases: isCode ? JSON.stringify(tests) : null,
          maxScore: grading === 'verified' && !survey ? (original.worth ?? 1) : 0,
          timeLimitMs: code?.timeLimitMs ?? 2500,
        });
        inventory.push({ lessonId: lesson.id, stepId, url, kind, openTests, state: !Object.hasOwn(types, kind) ? 'unsupported' : kind === 'video' && !video
          ? 'external-video' : reading ? 'material' : survey ? 'survey' : grading === 'verified' ? 'verified' : grading === 'examples' ? 'examples-only' : 'needs-grading',
          ...(missing.length ? { missing } : {}),
        });
      }
    }
  }
  assert.equal(new Set(steps.map(step => step.id)).size, steps.length, 'Дубли шагов');
  assert.equal(new Set(lessons.map(lesson => lesson.id)).size, lessons.length, 'Дубли уроков');
  const matchedPrivateSteps = new Set(steps.filter(step => JSON.parse(step.quizData).privateGrading &&
    JSON.parse(step.quizData).grading === 'verified').map(step => JSON.parse(step.quizData).sourceId));
  assert.equal(matchedPrivateSteps.size, privateStepIds.size, 'В закрытом банке есть шаг без проверенного соответствия');
  return { modules, lessons, steps, inventory, media };
}

function assertPreviewDatabase(environment) {
  assert.equal(environment.ILMHONA_ADVANCED_PREVIEW, '1', 'Импорт доступен только на тестовом стенде');
  const url = new URL(environment.DATABASE_URL);
  assert.ok(['postgresql:', 'postgres:'].includes(url.protocol));
  assert.equal(url.pathname, '/ilmhona_advanced_preview', 'Нужна выделенная БД ilmhona_advanced_preview');
  if (environment.DATABASE_URL_UNPOOLED) {
    const direct = new URL(environment.DATABASE_URL_UNPOOLED);
    assert.equal(direct.pathname, url.pathname, 'Прямое подключение должно указывать на ту же тестовую БД');
    assert.equal(direct.host, url.host.replace(/-pooler(?=\.)/, ''), 'Подключения должны указывать на один тестовый сервер');
  }
}

if (require.main === module) {
  const [action, configPath, directory, reportPath] = process.argv.slice(2);
  assert.ok(['audit', 'draft', 'preview'].includes(action), 'Usage: node scripts/import-stepik.cjs audit|draft|preview CONFIG EXPORT_DIR [REPORT]');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  const revision = config.captureDigest
    ? require('./stepik-browser-revision.cjs').buildBrowserRevision(config, readFileSync(directory),
        process.env.ILMHONA_BROWSER_REVIEW_FILE ? JSON.parse(readFileSync(process.env.ILMHONA_BROWSER_REVIEW_FILE, 'utf8')) : {})
    : buildRevision(config, directory);
  if (config.captureDigest && action !== 'audit') {
    assert.equal(process.env.ILMHONA_BROWSER_PREVIEW, String(config.id), 'Dedicated browser capture preview required');
  }
  const summary = { sections: revision.modules.length, lessons: revision.lessons.length, steps: revision.steps.length,
    states: revision.inventory.reduce((counts, entry) => { counts[entry.state] = (counts[entry.state] || 0) + 1; return counts; }, {}) };
  if (reportPath) writeFileSync(reportPath, JSON.stringify({ summary, inventory: revision.inventory }, null, 2) + '\n');
  console.log(summary);
  if (action !== 'audit') {
    assertPreviewDatabase(process.env);
    const { PrismaClient } = require('@prisma/client');
    const db = new PrismaClient();
    importRevision(db, config, revision, action === 'preview').catch(error => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
  }
}

module.exports = { buildRevision, importRevision, assertPreviewDatabase, planModuleArchive };
