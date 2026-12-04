const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { gunzipSync } = require('node:zlib');
const { legacyCredit, materialsCredit } = require('../src/data/python-course/materials-credit.cjs');
const { mediaHref } = require('../scripts/course-media.cjs');
const { normalizeHtml, originalTests, heading, safeUrl } = require('../scripts/stepik-html.cjs');
const graders = require('../src/data/stepik-58852/ilmhona-graders.cjs');
const authorInteraction = require('../scripts/stepik-interactions.cjs');
const functionGrader = require('../src/data/stepik-58852/function-graders.cjs');
const fixedOutputGrader = require('../src/data/stepik-58852/fixed-output-graders.cjs');

const expanded = require('../src/data/stepik-58852/expanded-graders.json');
const verifiedExpanded = new Set(require('../src/data/stepik-58852/verified-expanded.json'));
const platformCopy = require('../src/data/stepik-58852/platform-copy.json');
const courseGuide = require('../src/data/stepik-58852/course-guide.json');
const guideSteps = new Map(courseGuide.steps.map((step, index) => [step.id, { ...step, index }]));
const editorialCopy = require('../src/data/stepik-58852/editorial-copy.json');
const ilmhonaPack = require('../src/data/stepik-58852/ilmhona-interactions.json');
const shortAnswers = require('../src/data/stepik-58852/verified-short-answers.json');

const sourceDir = join(__dirname, '../src/data/stepik-58852');
const sourceDigest = '0d0d27a825f3b2470b23a263801e10eaa6fe1e7d74fd60fc48dc8f73b67e7066';
const hash = value => createHash('sha256').update(value).digest('hex');
const courseId = 'stepik-58852-course';
const liveSlug = 'python-lvl-0';
const practiceSlug = 'python-practice';
const stageSlug = 'python-stepik-58852-preview';
const archiveSlug = 'python-ilmhona-archive';
const importedTitle = 'Python level 0';
const types = {
  text: 'THEORY', code: 'CODE_PRACTICE', video: 'VIDEO', choice: 'STEPIK_CHOICE', string: 'STEPIK_STRING',
  number: 'STEPIK_NUMBER', matching: 'STEPIK_MATCHING', 'fill-blanks': 'STEPIK_FILL_BLANKS',
  sorting: 'STEPIK_SORTING', table: 'STEPIK_TABLE',
};
const missingByType = {
  choice: 'Оригинальные варианты и ключ ответов',
  string: 'Допустимые текстовые ответы и правила сравнения',
  number: 'Допустимые числа и точность',
  matching: 'Оригинальные пары, подписи и ключ',
  'fill-blanks': 'Шаблон пропусков, варианты и допустимые ответы',
  sorting: 'Оригинальные элементы и порядок',
  table: 'Оригинальные строки, колонки, режим выбора и ключ',
};

function indexById(rows) {
  const index = new Map(rows.map(row => [row.id, row]));
  assert.equal(index.size, rows.length, 'Уникальные идентификаторы Stepik');
  return index;
}

function videoSource(block, source) {
  const videos = (block.video?.urls ?? []).map(({ url, quality }) => ({ url: safeUrl(url, source), quality: Number(quality) }))
    .filter(({ url }) => url && /^https:\/\/cdn\.stepik\.net\/video\//.test(url));
  const best = videos.sort((a, b) => b.quality - a.quality)[0];
  return best ? mediaHref(best.url, 'video') : null;
}

function buildRevision({ verifyCandidates = false } = {}) {
  const raw = gunzipSync(readFileSync(join(sourceDir, 'source.json.gz')));
  assert.equal(hash(raw), sourceDigest, 'Исходная выгрузка должна быть побайтово неизменной');
  const source = JSON.parse(raw);
  assert.equal(source.course_id, 58852);
  const sourcePack = process.env.STEPIK_AUTHOR_PACK;
  const pack = sourcePack ? JSON.parse(readFileSync(sourcePack, 'utf8')) : null;
  if (pack) assert.equal(pack.sourceDigest, sourceDigest);
  assert.equal(ilmhonaPack.sourceDigest, sourceDigest);
  const interactions = new Map(Object.entries(pack?.interactions ?? {}));
  const ilmhonaInteractions = new Map(Object.entries(ilmhonaPack.interactions));
  const modules = [], lessons = [], steps = [], audit = [], closed = [];
  const declaredSections = indexById(source.sections);
  const declaredUnits = indexById(source.units);
  const declaredLessons = indexById(source.lessons);
  const declaredSteps = indexById(source.steps);

  for (const sectionId of source.course.sections) {
    const section = declaredSections.get(sectionId);
    assert.equal(section.course, source.course_id);
    const moduleId = 'stepik-58852-section-' + sectionId;
    modules.push({ id: moduleId, courseId, weekNumber: section.position, orderIndex: section.position - 1,
      title: sectionId === courseGuide.sectionId ? 'Как пользоваться курсом' : section.title, description: section.is_exam ? 'Проверочная работа' : '' });
    for (const unitId of section.units) {
      const unit = declaredUnits.get(unitId);
      assert.equal(unit.section, sectionId);
      const lesson = declaredLessons.get(unit.lesson);
      if (!lesson.steps.length && !lesson.is_public) {
        closed.push({ stepikId: lesson.id, section: section.title, title: lesson.title, sourceUrl: lesson.canonical_url });
        continue;
      }
      const lessonId = 'stepik-58852-lesson-' + lesson.id;
      const lessonTitle = ({ 363342: 'Как пользоваться Ilmhona', 1602702: 'Как отслеживать результат', 363346: 'Источники учебных материалов', 982609: 'Содержание курса Python' })[lesson.id] ?? lesson.title;
      const archivedIntro = sectionId === courseGuide.sectionId && lesson.id !== courseGuide.lessonId;
      lessons.push({ id: lessonId, moduleId, title: lessonTitle, description: '',
        orderIndex: archivedIntro ? -unit.position : lesson.id === courseGuide.lessonId ? 0 : unit.position - 1,
        ...(lesson.id === courseGuide.lessonId ? { estimatedMinutes: 5 } : {}) });
      for (const [orderIndex, sourceId] of lesson.steps.entries()) {
        const original = declaredSteps.get(sourceId);
        assert.equal(original.lesson, lesson.id);
        assert.equal(original.position, orderIndex + 1);
        const id = 'stepik-58852-step-' + sourceId;
        const block = original.block;
        const kind = block.name;
        const isCode = kind === 'code';
        assert.ok(types[kind], 'Неподдерживаемый тип ' + kind);
        const originalHtml = block.text ?? '';
        const replacements = editorialCopy[sourceId] ?? [];
        const adapt = value => replacements.reduce((text, [before, after]) => text.replaceAll(before, after), value);
        const replacement = platformCopy[sourceId];
        const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
        const displayHtml = replacement
          ? '<h2>' + escape(replacement.title) + '</h2>' + replacement.body.split('\n\n').map(value => '<p>' + escape(value) + '</p>').join('')
          : adapt(originalHtml);
        const normalized = normalizeHtml(displayHtml, original.source_url, declaredLessons);
        let { html } = normalized;
        const { changes } = normalized;
        if (!replacement && displayHtml !== originalHtml) changes.push('Ilmhona: редакционная адаптация текста или примеров без изменения учебной цели');
        const structured = block.options?.samples ?? [];
        const publicTests = isCode ? originalTests(block) : [];
        assert.deepEqual(publicTests.filter(test => test.origin === 'stepik-sample').map(test => [test.input, test.expectedOutput]), structured);
        // Keep the original archive and sample count; apply the same reviewed replacements
        // to visible examples and their server-side expected values.
        for (const test of publicTests) {
          test.input = adapt(test.input);
          test.expectedOutput = adapt(test.expectedOutput);
        }
        // Ilmhona runs Python 3.11. Use the nearest lower original template when present.
        const version = ['python3.10', 'python3.12', 'python3'].find(key => block.options?.code_templates?.[key]);
        const starterCode = isCode ? adapt(block.options.code_templates?.[version] ?? '') : null;
        const templateHeaderLines = block.options?.code_templates_header_lines_count?.[version] ?? 0;
        const templateFooterLines = block.options?.code_templates_footer_lines_count?.[version] ?? 0;
        const candidate = expanded[sourceId];
        const verified = candidate && (verifiedExpanded.has(sourceId) || verifyCandidates);
        const [solution = null, extraTests = []] = (verified ? [candidate.solution, candidate.tests] : null) ?? graders[sourceId] ?? functionGrader(sourceId, starterCode) ??
          (isCode && !structured.length ? fixedOutputGrader(sourceId, starterCode) : null) ?? [];
        const solutionCode = solution === null ? null : adapt(solution);
        const checks = extraTests.map(([input, expectedOutput]) => ({ input: adapt(input), expectedOutput: adapt(expectedOutput), isHidden: true, origin: 'ilmhona' }));
        if (verified && candidate.numeric) {
          for (const test of [...publicTests, ...checks]) test.numericAbsoluteTolerance = 1e-9;
        }
        if (verified && candidate.unordered) {
          for (const test of [...publicTests, ...checks]) test.unorderedLines = true;
        }
        if (sourceId === 1019986) {
          for (const test of publicTests) {
            if (test.input === '56') test.ignoreFinalSpace = true;
          }
        }
        if (sourceId === 1103842) {
          for (const test of publicTests.filter(t => t.origin === 'stepik-open-table')) test.numericRelativeTolerance = 5e-6;
        }
        if (sourceId === 1098955) {
          for (const test of publicTests.filter(t => t.input === '15')) test.ignoreFinalSpace = true;
        }
        if ([1017264, 1121051, 1179362, 1178760, 1177782].includes(sourceId)) {
          for (const test of publicTests.filter(t => /^[\n \u00a0]+$/.test(t.expectedOutput))) test.ignoreEmptyArtifact = true;
        }
        const codeRules = new Set(verified ? candidate.rules ?? [] : []);
        if (solutionCode && starterCode) {
          const name = /^def (\w+)/m.exec(starterCode)?.[1];
          if (name) codeRules.add('function:' + name);
        }
        if (sourceId === 966910) codeRules.add('sequence-print');
        if (codeRules.size) {
          const test = publicTests[0] ?? checks[0];
          test.codeRules = [...codeRules];
        }
        if (sourceId === 1210468) {
          for (const test of [...publicTests, ...checks]) test.numericAbsoluteTolerance = 1e-9;
          changes.push('Проверка Ilmhona допускает погрешность 0,000000001 при сравнении вещественного результата');
        }
        if (solutionCode) assert.ok(isCode && publicTests.length + checks.length > 0);
        const key = String(sourceId);
        const authorRecord = interactions.get(key) ?? ilmhonaInteractions.get(key);
        ilmhonaInteractions.delete(key);
        const survey = authorRecord?.survey === true;
        const materialOrigin = authorRecord?.materialOrigin === 'ilmhona' ? 'ilmhona' : null;
        if (materialOrigin) {
          assert.ok(missingByType[kind] && kind !== 'string' && kind !== 'number');
          changes.push(authorRecord.replacement
            ? 'Ilmhona: адаптированное условие и варианты'
            : 'Ilmhona: добавлены варианты к исходному условию');
          if (authorRecord.replacement) html = '<p>' + escape(authorRecord.replacement) + '</p>';
          if (authorRecord.conditionAddendum) {
            html += '<p>' + escape(authorRecord.conditionAddendum) + '</p>';
            changes.push('Ilmhona: уточнение к упражнению');
          }
        }
        const multiple = Boolean(block.options?.is_multiple_choice);
        if (authorRecord) interactions.delete(String(sourceId));
        const record = authorRecord ?? shortAnswers[sourceId];
        if (authorRecord?.gradingOrigin !== undefined) {
          assert.ok(['stepik', 'ilmhona'].includes(authorRecord.gradingOrigin), 'Неизвестный источник ключа');
        }
        const supplemental = record ? authorInteraction(kind, multiple, record) : null;
        const gradedInteraction = Boolean(supplemental?.accepted.length);
        if (survey) assert.ok(materialOrigin && kind === 'choice' && !gradedInteraction);
        const available = gradedInteraction || survey;
        const grading = solutionCode || available ? 'verified' : 'unavailable';
        const video = kind === 'video' ? videoSource(block, original.source_url) : null;
        const missing = missingByType[kind] && !available ? [missingByType[kind]] : [];
        if (isCode) {
          if (!structured.length) missing.push(solutionCode
            ? 'В выгрузке нет структурированных примеров; проверка Ilmhona по исходному условию'
            : 'В выгрузке нет структурированных примеров');
          if (!solutionCode) missing.push('Комплект Ilmhona пока не прошёл проверку в WASI');
          if (sourceId === 1019986) changes.push('Только в открытом тесте 56 допускается конечный пробел из исходных данных');
        }
        if (kind === 'video' && !video) missing.push('Разрешённый адрес видеопотока');
        if (Object.hasOwn(platformCopy, sourceId)) {
          assert.equal(kind, 'text', 'Platform copy must only replace an explicitly audited organizational text step');
          changes.push('Служебная инструкция Ilmhona. Исходный HTML сохранён в архиве');
        }
        if ([5652002, 5272807, 3915770, 5766211, 1015807, 1015808].includes(sourceId)) {
          changes.push('Пояснение Ilmhona о служебных элементах оригинала');
        }
        const metadata = { sourceId, sourceUrl: original.source_url, kind, grading, video, missing,
          multiple, materialOrigin, survey, gradingOrigin: !solutionCode && !available ? null
            : authorRecord ? authorRecord.gradingOrigin ?? 'stepik' : 'ilmhona', ...supplemental };
        if (isCode) Object.assign(metadata, {
          templateHeaderLines, templateFooterLines,
          methodReview: codeRules.size > 0 || [1158109, 1184864].includes(sourceId),
        });
        const guideStep = lesson.id === courseGuide.lessonId ? guideSteps.get(sourceId) : undefined;
        const visibleOrder = sectionId === courseGuide.sectionId
          ? guideStep?.index ?? -(orderIndex + 1)
          : orderIndex;
        if (guideStep) {
          assert.equal(kind, 'text');
          if (guideStep.image) html += '<figure class="course-guide-figure"><a href="/guide/' + guideStep.image + '" target="_blank" rel="noopener noreferrer"><img src="/guide/' + guideStep.image + '" loading="lazy" alt="' + escape(guideStep.caption) + '" /></a><figcaption>' + escape(guideStep.caption) + ' · Нажмите на изображение, чтобы увеличить.</figcaption></figure>';
          if (guideStep.link) html += '<p><a href="' + guideStep.link.href + '">' + escape(guideStep.link.label) + '</a></p>';
          changes.push(guideStep.image ? 'Краткая инструкция и снимок интерфейса Ilmhona' : 'Краткая инструкция Ilmhona');
        }
        steps.push({ id, lessonId, orderIndex: visibleOrder, stepType: types[kind], title: replacement?.title ?? (survey && authorRecord?.replacement ? authorRecord.replacement : heading(adapt(originalHtml), lessonTitle + ' · ' + (orderIndex + 1))),
          content: html, starterCode, solutionCode, testCases: isCode ? JSON.stringify([...publicTests, ...checks]) : null,
          quizData: JSON.stringify(metadata), maxScore: survey ? 0 : original.worth,
          // The divisor-sum exercise accepts a full scan on the 2,111,131 sample in WASI.
          timeLimitMs: sourceId === 1034865 ? 8000 : 2500 });
        audit.push({ sourceId, sourceUrl: original.source_url, id, lessonId, orderIndex, kind, status: 'imported', grading: ['text', 'video'].includes(kind) ? 'not-applicable' : grading,
          gradingOrigin: metadata.gradingOrigin ?? '', materialOrigin: materialOrigin ?? '', survey,
          structuredSamples: structured.length, openTableTests: publicTests.filter(test => test.origin === 'stepik-open-table').length,
          localHiddenTests: checks.length, restrictions: [...codeRules].join(", "), hasStarter: Boolean(starterCode), templateHeaderLines, templateFooterLines,
          missing: missing.join('; '), originalHtmlSha256: hash(originalHtml), importedHtmlSha256: hash(html), changes: changes.join('; ') });
      }
    }
  }
  assert.equal(ilmhonaInteractions.size, 0, 'В пакете Ilmhona есть неизвестные шаги');
  assert.equal(interactions.size, 0, 'В авторском пакете есть неизвестные шаги');
  assert.equal(new Set(modules.map(row => row.id)).size, source.sections.length);
  assert.equal(lessons.length + closed.length, source.units.length);
  assert.equal(new Set(steps.map(row => row.id)).size, source.steps.length);
  return { modules, lessons, steps, audit, closed };
}

async function seedStepik(prisma, { activate = false, rollback = false, publishStudy = false } = {}) {
  const revision = rollback ? null : buildRevision();
  return prisma.$transaction(async db => {
    await db.$queryRaw`SELECT pg_advisory_xact_lock(714128410362214051)::text`;
    if (publishStudy) {
      // Add only the flag read by this version. Old builds keep their original catalog.
      await db.$executeRaw`ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "isStudyPublished" BOOLEAN NOT NULL DEFAULT false`;
    }
    const active = publishStudy ? null : await db.course.findUnique({ where: { slug: liveSlug } });
    if (publishStudy) {
      const existing = await db.course.findUnique({ where: { id: courseId }, select: { slug: true } });
      assert.ok(!existing || existing.slug === practiceSlug, 'The imported curriculum already has another address');
    }
    // Previously published Ilmhona rows are not regenerated during this import.
    const legacy = publishStudy ? null : await db.lessonStep.findUnique({
      where: { id: 'python-1ae5ccf308fa838babdc01a0645ed09b-il26-theory-1' },
      select: { id: true, content: true },
    });
    if (legacy?.content.includes(legacyCredit)) {
      await db.lessonStep.update({ where: { id: legacy.id }, data: { content: legacy.content.replace(legacyCredit, materialsCredit) } });
    }
    if (rollback) {
      if (active?.id !== courseId) return false;
      const archive = await db.course.findUnique({ where: { slug: archiveSlug } });
      assert.ok(archive, 'Для отката нужна архивная редакция Ilmhona');
      await db.course.update({ where: { id: courseId }, data: { slug: stageSlug, isPublished: false } });
      await db.course.update({ where: { id: archive.id }, data: { slug: liveSlug, title: 'Python LVL 0' } });
      return true;
    }
    const isLive = active?.id === courseId;
    const course = { title: importedTitle, duration: revision.lessons.filter(lesson => lesson.orderIndex >= 0).length + ' уроков',
      description: 'Практика Python с нуля: ввод и вывод, условия, циклы, строки, списки и функции.' };
    if (activate && active && !isLive) {
      // Preserve the previous course and every related record under its archive address.
      assert.equal(await db.course.count({ where: { slug: archiveSlug } }), 0, 'Адрес архива уже занят');
      await db.course.update({ where: { id: active.id }, data: { slug: archiveSlug, title: 'Python LVL 0 · архив Ilmhona' } });
    }
    const published = activate || isLive;
    const data = publishStudy
      ? { ...course, slug: practiceSlug, isPublished: false, isStudyPublished: true }
      : { ...course, slug: published ? liveSlug : stageSlug, isPublished: published };
    await db.course.upsert({ where: { id: courseId }, create: { id: courseId, ...data }, update: data });
    for (const [model, rows] of [[db.module, revision.modules], [db.lesson, revision.lessons], [db.lessonStep, revision.steps]]) {
      const known = new Map((await model.findMany({ where: { id: { in: rows.map(row => row.id) } } })).map(row => [row.id, row]));
      const newRows = rows.filter(row => !known.has(row.id));
      for (let offset = 0; offset < newRows.length; offset += 100) {
        await model.createMany({ data: newRows.slice(offset, offset + 100) });
      }
      for (const { id, ...row } of rows.filter(row => known.has(row.id))) {
        if (Object.entries(row).some(([key, value]) => known.get(id)[key] !== value)) {
          await model.update({ where: { id }, data: row });
        }
      }
    }
    return true;
  }, { timeout: 180_000 });
}

if (require.main === module) {
  const [action = '--stage', path] = process.argv.slice(2);
  assert.ok(['--audit', '--stage', '--activate', '--rollback', '--publish-study'].includes(action), 'Неизвестный режим импорта');
  if (action === '--audit') {
    const { audit, closed } = buildRevision();
    if (path) writeFileSync(path, JSON.stringify({ sourceDigest, audit, closed }, null, 2) + '\n');
    const counts = audit.reduce((out, row) => ({ ...out, [row.kind]: (out[row.kind] ?? 0) + 1 }), {});
    console.log({ sourceDigest, counts, closed: closed.length, verifiedCode: audit.filter(row => row.kind === 'code' && row.grading === 'verified').length,
      verifiedShortAnswers: audit.filter(row => ['string', 'number'].includes(row.kind) && row.grading === 'verified').length,
      structured: audit.reduce((n, row) => n + row.structuredSamples, 0),
      openTables: audit.reduce((n, row) => n + row.openTableTests, 0) });
  } else {
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    seedStepik(prisma, { activate: action === '--activate', rollback: action === '--rollback', publishStudy: action === '--publish-study' })
      .then(changed => console.log(changed ? 'Операция с редакцией Stepik завершена' : 'Активная редакция не изменилась'))
      .catch(error => { console.error(error); process.exitCode = 1; })
      .finally(() => prisma.$disconnect());
  }
}
module.exports = { buildRevision, seedStepik, courseId };
