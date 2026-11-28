const assert = require('node:assert/strict');
const { parseDocument } = require('htmlparser2');
const { textContent } = require('domutils');
const { buildRevision } = require('../prisma/seed-stepik.js');
const copy = require('../src/data/stepik-58852/platform-copy.json');

const revision = buildRevision();
assert.equal(revision.steps.length, 994);
const brand = /stepik|stepic|степик|стэпик/iu;
const failures = [];
for (const row of [...revision.modules, ...revision.lessons]) {
  if (brand.test(row.title) || brand.test(row.description ?? '')) failures.push([row.id, 'title/description']);
}
for (const step of revision.steps) {
  const data = JSON.parse(step.quizData);
  const display = Object.hasOwn(copy, data.sourceId) ? copy[data.sourceId] : textContent(parseDocument(step.content));
  const fields = { title: step.title, display, starter: step.starterCode ?? '', solution: step.solutionCode ?? '',
    interaction: JSON.stringify(data.interaction ?? null) };
  for (const [key, value] of Object.entries(fields)) if (brand.test(value)) failures.push([step.id, key]);
  for (const test of JSON.parse(step.testCases ?? '[]')) {
    if (!test.isHidden && brand.test(test.input + '\n' + test.expectedOutput)) failures.push([step.id, 'visible example']);
  }
  // External image and video URLs, author credits and source metadata are intentional.
}
assert.deepEqual(failures, []);
assert.equal(revision.audit.reduce((total, step) => total + step.structuredSamples, 0), 705);
console.log('994 instructional steps audited: no third-party platform name in visible text or public examples.');
