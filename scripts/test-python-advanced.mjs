import "./test-python-output-properties.cjs";
import "./test-python-function-exercise.mjs";
import "./test-python-matrix-output.cjs";
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildAdvancedRevision, assertPreviewDatabase } from '../prisma/seed-python-advanced.js';
import beginnerSeed from '../prisma/seed-stepik.js';
import { checkStepik, readStepik } from '../src/lib/stepik.ts';
import { lessonHref, storedLessonId, publicStepId, storedStepId } from '../src/lib/lesson-address.cjs';
import { submitPythonCode } from '../src/lib/python-runner.ts';

const revision = buildAdvancedRevision();
const bannedBrand = /stepi[ck]|ст[еэ]пик/iu;
for (const course of [beginnerSeed.buildRevision(), revision]) {
  for (const item of [...course.modules, ...course.lessons]) {
    assert(!bannedBrand.test(item.title), item.id);
  }
  for (const step of course.steps) {
    const metadata = readStepik(step.id, step.quizData);
    const examples = JSON.parse(step.testCases ?? '[]').filter(test => !test.isHidden);
    assert(!bannedBrand.test(JSON.stringify([step.title, step.content, step.starterCode, metadata?.interaction,
      examples.map(({ input, expectedOutput, fixtures }) => [input, expectedOutput, fixtures])])), step.id);
  }
}
const exampleTask = revision.steps.find(step => step.id === 'stepik-68343-step-1900173');
const publishedExamples = JSON.parse(exampleTask.testCases).filter(test => test.origin === 'stepik-sample');
assert.equal(publishedExamples.length, 2);
assert(publishedExamples.some(example => example.input.includes('spiket.example')));
assert.equal(revision.modules.length, 21);
assert.equal(revision.lessons.length, 70);
assert.equal(revision.steps.length, 948);
assert.equal(revision.inventory.filter(entry => entry.state === 'lesson-unavailable').length, 3);
assert.deepEqual(revision.media, JSON.parse(readFileSync(new URL('../src/data/stepik-68343/media-origin.json', import.meta.url))));
assert.throws(() => assertPreviewDatabase({ ILMHONA_ADVANCED_PREVIEW: '1', DATABASE_URL: 'postgresql://localhost/ilmhona' }));
assert.throws(() => assertPreviewDatabase({ DATABASE_URL: 'postgresql://localhost/ilmhona_advanced_preview' }));
for (const lesson of revision.lessons) assert.equal(storedLessonId(lessonHref(lesson.id).split('/').at(-1)), lesson.id);

let code = 0;
let answers = 0;
let tests = 0;
let surveys = 0;
for (const step of revision.steps) {
  assert.equal(storedStepId(publicStepId(step.id)), step.id);
  const metadata = readStepik(step.id, step.quizData);
  assert(metadata, step.id);
  if (metadata.grading !== 'verified') continue;
  if (metadata.survey) {
    assert.equal(step.maxScore, 0, step.id);
    assert.equal(metadata.accepted.length, 0, step.id);
    assert.equal(checkStepik(metadata, [0]), true, step.id);
    assert.equal(checkStepik(metadata, []), false, step.id);
    assert.equal(checkStepik(metadata, [metadata.interaction.options.length]), false, step.id);
    surveys++;
  } else if (step.solutionCode) {
    const cases = JSON.parse(step.testCases);
    const accepted = await submitPythonCode(step.solutionCode, cases, step.maxScore, step.timeLimitMs);
    assert.deepEqual([accepted.status, accepted.passedTests], ['ACCEPTED', cases.length], step.id);
    const rejected = await submitPythonCode(step.solutionCode + '\nprint("unexpected output")\n', [cases[0]], step.maxScore, step.timeLimitMs);
    assert.equal(rejected.status, 'WRONG_ANSWER', step.id);
    code++;
    tests += cases.length;
  } else {
    assert(metadata.accepted?.length, step.id);
    for (const key of metadata.accepted) assert.equal(checkStepik(metadata, key), true, step.id);
    assert.equal(checkStepik(metadata, null), false, step.id);
    answers++;
  }
}
assert.equal(surveys, 4);
console.log({ code, answers, surveys, tests, inventory: revision.inventory.length });
