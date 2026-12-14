const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { normalizeHtml, heading } = require('./stepik-html.cjs');
const makeInteraction = require('./stepik-interactions.cjs');

function indexBy(rows, key) {
  const index = new Map();
  for (const row of rows) {
    const id = key(row);
    assert.ok(!index.has(id), 'Duplicate capture record ' + id);
    index.set(id, row);
  }
  return index;
}

const location = r => [r.lesson_id, r.unit_id, r.position].join(':');
const escapeHtml = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const positive = n => Number.isSafeInteger(n) && n > 0;

function buildBrowserRevision(config, bytes, review = {}) {
  const digest = createHash('sha256').update(bytes).digest('hex');
  assert.equal(config.captureDigest, digest, 'Unexpected capture revision');
  const data = JSON.parse(bytes);
  assert.equal(data.format, 'ilmhona-stepik-visible-html-v1');
  assert.equal(data.course_id, config.id);
  assert.ok(positive(config.id) && config.id !== 58852 && config.id !== 68343);
  assert.equal(config.slug, 'stepik-python-' + config.id);
  if (review.steps) assert.equal(review.captureDigest, digest, 'Review belongs to another capture');
  const raw = indexBy(data.steps, location);
  const repaired = indexBy(data.browser_repair.records, location);
  const lessonMap = indexBy(data.lessons, l => l.lesson_id);
  const links = new Map([...lessonMap].map(([id, l]) => [id, { id, steps: l.captured_positions }]));
  const prefix = 'stepik-' + config.id + '-';
  const sections = indexBy(data.sections, s => s);
  const modules = [...sections.keys()].map((title, i) => ({
    id: prefix + 'section-' + (i + 1), courseId: prefix + 'course', title,
    orderIndex: i, weekNumber: i + 1, description: '',
  }));
  const bySection = new Map(modules.map(m => [m.title, m]));
  const lessons = [], steps = [], inventory = [];
  const positions = new Set();
  for (const lesson of lessonMap.values()) {
    const module = bySection.get(lesson.section_title);
    assert.ok(module && positive(lesson.lesson_id) && positive(lesson.unit_id) && positive(lesson.position));
    // The collector reports position 1 for every lesson. The outline label
    // retains both ordinals, including when the capture order differs.
    const outline = /^(\d+)\.(\d+)\s+/.exec(lesson.label);
    assert.ok(outline && Number(outline[1]) === module.weekNumber && positive(Number(outline[2])));
    const lessonPosition = Number(outline[2]);
    const sectionPosition = module.id + ':' + lessonPosition;
    assert(!positions.has(sectionPosition), 'Duplicate lesson position');
    positions.add(sectionPosition);
    assert.ok(positive(lesson.expected_step_count) && lesson.expected_step_count < 10000);
    const id = prefix + 'lesson-' + lesson.lesson_id;
    const title = lesson.label.replace(/^\d+\.\d+\s+/, '');
    lessons.push({ id, moduleId: module.id, title, description: '', orderIndex: lessonPosition - 1, estimatedMinutes: 30 });
    for (let position = 1; position <= lesson.expected_step_count; position++) {
      const key = [lesson.lesson_id, lesson.unit_id, position].join(':');
      const source = raw.get(key), record = repaired.get(key);
      assert.ok(source && record, 'Missing capture record ' + key);
      const sourceId = lesson.lesson_id * 10000 + position;
      assert.ok(positive(sourceId));
      const url = 'https://stepik.org/lesson/' + lesson.lesson_id + '/step/' + position;
      const edited = review.steps?.[key] ?? {};
      let kind = record.type, stepType = 'STEPIK_UNSUPPORTED', interaction, isSurvey = false;
      const content = normalizeHtml(source.content_html, url, links, {
        courseId: config.id, courseSlug: config.slug, resolveMedia: () => null, mediaEditorial: {},
      }).html;
      assert.ok(content.trim(), 'Empty prompt ' + key);
      let missing = [], tests = null, solution = null;
      let grading = 'unavailable';
      if ((record.type === 'material' && record.prompt_verified) || edited.reading === true) {
        kind = 'text'; stepType = 'THEORY';
      } else if (kind.startsWith('choice-') || edited.options) {
        const options = edited.options ?? record.options.map(o => o.text);
        assert.ok(options.length >= 2 && options.every(s => typeof s === 'string' && s.trim()));
        const multiple = kind === 'choice-multiple';
        const accepted = edited.accepted ?? [];
        isSurvey = edited.survey === true;
        assert.ok(!isSurvey || accepted.length === 0);
        interaction = makeInteraction('choice', multiple, { interaction: { kind: 'choice', options, multiple }, accepted });
        if (accepted.length || isSurvey) grading = 'verified';
        else missing.push('Проверенный ключ к вопросу');
        kind = 'choice'; stepType = 'STEPIK_CHOICE';
      } else if (kind === 'input-answer' || edited.accepted) {
        kind = 'string'; stepType = 'STEPIK_STRING';
        interaction = makeInteraction(kind, false, { interaction: { kind }, accepted: edited.accepted ?? [] });
        if (interaction.accepted.length) grading = 'verified';
        else missing.push('Проверенный текстовый ответ');
      } else if (kind === 'code') {
        stepType = 'CODE_PRACTICE';
        if (edited.code) {
          const bank = edited.code;
          assert.ok(typeof bank.solution === 'string' && bank.solution.trim());
          assert.ok(bank.tests.length >= 2 && bank.tests.length <= 32);
          tests = bank.tests.map(([input, expectedOutput]) => {
            assert.ok(typeof input === 'string' && typeof expectedOutput === 'string');
            return { input, expectedOutput, isHidden: true, origin: 'ilmhona', ...(bank.oopProbe ? { oopProbe: true } : {}) };
          });
          solution = bank.solution;
          grading = 'verified';
        } else missing.push('Проверенный эталон и закрытые тесты Ilmhona');
      } else missing.push('Подтверждённый тип задания и содержимое интерактивного поля');
      const metadata = { sourceId, sourceUrl: url, captureDigest: digest, kind, grading, missing, video: null, ...interaction,
        ...(isSurvey ? { survey: true } : {}),
        ...(grading === 'verified' ? { gradingOrigin: 'ilmhona', privateGrading: true } : {}),
        ...(edited.note || edited.starter ? { materialOrigin: 'ilmhona' } : {}) };
      const note = edited.note ? '<p><strong>Адаптация Ilmhona.</strong> ' + escapeHtml(edited.note) + '</p>' : '';
      steps.push({ id: prefix + 'step-' + sourceId, lessonId: id, orderIndex: position - 1, stepType,
        title: heading(content, title + ' · ' + position), content: content + note,
        starterCode: stepType === 'CODE_PRACTICE' ? edited.starter ?? '' : null,
        solutionCode: solution, quizData: JSON.stringify(metadata), testCases: tests ? JSON.stringify(tests) : null,
        maxScore: grading === 'verified' && !isSurvey ? 1 : 0, timeLimitMs: 3000 });
      inventory.push({ key, url, type: record.type, capture: record.status,
        state: kind === 'text' ? 'material' : isSurvey ? 'survey' : grading,
        starter: edited.starter ? 'ilmhona' : undefined, missing });
    }
  }
  assert.equal(steps.length, raw.size);
  assert.equal(steps.length, repaired.size);
  for (const key of Object.keys(review.steps ?? {})) assert.ok(raw.has(key), 'Unmatched reviewed step ' + key);
  return { modules, lessons, steps, inventory };
}
module.exports = { buildBrowserRevision };
