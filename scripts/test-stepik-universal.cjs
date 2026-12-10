const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { gzipSync } = require('node:zlib');
const { loadPrivateGraders } = require('./stepik-private-graders.cjs');
const { buildRevision, assertPreviewDatabase, planModuleArchive } = require('./import-stepik.cjs');

const directory = mkdtempSync(join(tmpdir(), 'stepik-import-'));
try {
  const source = {
    course: { id: 901, sections: [42, 43], is_public: true, is_paid: false },
    sections: [{ id: 42, title: 'Python', position: 1, units: [10] }],
    units: [{ id: 10, section: 42, lesson: 12, position: 1 }],
    lessons: [{ id: 12, title: 'Урок', is_public: true, steps: [100, 101, 102, 103] }],
    steps: [
      { id: 100, lesson: 12, position: 1, block: { name: 'text', text: '<h2>Введение</h2><script>bad()</script>' } },
      { id: 101, lesson: 12, position: 2, block: { name: 'code', options: { samples: [['2', '4']] } } },
      { id: 102, lesson: 12, position: 3, block: { name: 'constructor' } },
    ],
  };
  const archive = gzipSync(JSON.stringify(source));
  writeFileSync(join(directory, 'source.json.gz'), archive);
  const config = { id: 901, slug: 'stepik-python-901', title: 'Проверка', description: 'Курс',
    attribution: 'Авторы тестовых материалов', license: 'CC BY-SA 4.0',
    archiveDigest: createHash('sha256').update(archive).digest('hex') };
  const revision = buildRevision(config, directory);
  assert.deepEqual(revision.steps.map(step => step.id), ['stepik-901-step-100', 'stepik-901-step-101', 'stepik-901-step-102']);
  assert.doesNotMatch(revision.steps[0].content, /<script>/);
  assert.equal(revision.steps[1].maxScore, 0);
  assert.equal(revision.steps[2].stepType, 'STEPIK_UNSUPPORTED');
  assert.deepEqual(revision.inventory.map(row => row.state), ['material', 'examples-only', 'unsupported', 'step-unavailable', 'section-unavailable']);
  assert.throws(() => buildRevision({ ...config, archiveDigest: '0'.repeat(64) }, directory));
  assert.throws(() => assertPreviewDatabase({ ILMHONA_ADVANCED_PREVIEW: '1',
    DATABASE_URL: 'postgresql://preview-a/ilmhona_advanced_preview',
    DATABASE_URL_UNPOOLED: 'postgresql://preview-b/ilmhona_advanced_preview' }));
  const bank = { version: 1, courseId: config.id, archiveDigest: config.archiveDigest,
    code: { 101: { solution: 'print(4)', tests: [['3','6'], ['4','8']] } }, interactions: {} };
  const privateGraders = loadPrivateGraders(JSON.stringify(bank), config);
  const graded = buildRevision(config, directory, { codeGraders: privateGraders.code, privateStepIds: new Set([101]) });
  assert.equal(JSON.parse(graded.steps[1].quizData).privateGrading, true);
  assert.equal(JSON.parse(graded.steps[1].testCases).filter(test => test.isHidden).length, 2);
  assert.throws(() => loadPrivateGraders(JSON.stringify({ ...bank, courseId: 902 }), config));
  assert.throws(() => loadPrivateGraders('{ private contents', config), error => !error.message.includes('contents'));
  const archiveConfig = { id: 68343, title: 'Python Level 1' };
  const full = {
    modules: [
      { id: 'intro', courseId: 'stepik-68343-course', orderIndex: 0, weekNumber: 1 },
      { id: 'recap', courseId: 'stepik-68343-course', orderIndex: 1, weekNumber: 2 },
    ],
    lessons: [{ id: 'original-intro-lesson', moduleId: 'intro' }, { id: 'recap-lesson', moduleId: 'recap' }],
  };
  const layout = planModuleArchive(archiveConfig, full, ['intro']);
  assert.equal(layout.archive.isPublished, false);
  assert.equal(layout.archive.isStudyPublished, false);
  assert.equal(layout.visibleLessons, 1);
  assert.equal(layout.modules[0].courseId, layout.archive.id);
  assert.equal(layout.modules[1].courseId, 'stepik-68343-course');
  assert.equal(layout.modules[1].orderIndex, 0);
  assert.equal(layout.modules[1].weekNumber, 1);
  assert.equal(full.modules[0].courseId, 'stepik-68343-course');
  assert.equal(full.modules[1].orderIndex, 1);
  assert.equal(planModuleArchive(archiveConfig, full).visibleLessons, 2);
  assert.throws(() => planModuleArchive(archiveConfig, full, ['unknown']));
  console.log('Universal Stepik adapter checks passed');
} finally {
  rmSync(directory, { recursive: true, force: true });
}
