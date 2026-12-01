const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { modules, legacyModules } = require('../src/data/python-course');

const oldIds = legacyModules.flatMap(module => module.lessons.map(lesson => lesson.id));
const lessons = modules.flatMap(module => module.lessons);
const unique = new Set(lessons.map(lesson => lesson.id));
assert.equal(unique.size, lessons.length);
assert(oldIds.every(id => unique.has(id)), 'Every historical lesson keeps its ID');

const seen = new Set();
const counts = { modules: modules.length, lessons: lessons.length, theory: 0, quizzes: 0, multi: 0, code: 0, tests: 0, homework: 0, projects: 0 };
const failures = [];
const jobs = [];

for (const lesson of lessons) {
  if (lesson.title.startsWith('Мини-проект:')) counts.projects++;
  assert.equal(new Set(lesson.steps.map(step => step.key)).size, lesson.steps.length, lesson.title);
  const homework = lesson.steps.filter(step => step.key.startsWith('il26-home-'));
  if (homework.length) assert.deepEqual(lesson.steps.slice(-homework.length), homework, lesson.title);
  counts.homework += homework.length;

  for (const [index, example] of lesson.examples.entries()) {
    jobs.push([lesson.key + '/пример ' + (index + 1), example.code, '', example.output + '\n']);
  }

  for (const step of lesson.steps) {
    const name = lesson.key + '/' + step.key;
    if (step.stepType === 'THEORY') {
      counts.theory++;
      assert(step.content.includes('### Частая ошибка') && step.content.length > 450, name);
    } else if (step.stepType === 'QUIZ') {
      for (const question of step.quizData) {
        counts.quizzes++;
        if (question.multiple) counts.multi++;
        assert.equal(new Set(question.options).size, question.options.length, name);
        assert(question.correctIndexes.length > 0 && question.correctIndexes.every(index => index >= 0 && index < question.options.length), name);
      }
    } else if (step.stepType === 'CODE_PRACTICE') {
      counts.code++;
      assert(step.solutionCode && step.starterCode && step.content.includes('#### Входные данные'), name);
      assert(!seen.has(step.solutionCode), 'Duplicate full reference code: ' + name);
      seen.add(step.solutionCode);
      const cases = step.testCases;
      assert(cases[0] && !cases[0].isHidden, name);
      if (cases.some(test => test.input !== '')) {
        assert(cases.length >= 3 && cases.some(test => test.isHidden), name);
        assert.equal(new Set(cases.map(test => test.input)).size, cases.length, name);
      }
      for (const [index, test] of cases.entries()) {
        counts.tests++;
        jobs.push([name + '/тест ' + (index + 1), step.solutionCode, test.input, test.expectedOutput]);
      }
    }
  }
}
assert(counts.quizzes + counts.code >= 500 && counts.projects >= 6);
if (process.argv.includes('--manifest')) {
  process.stdout.write(JSON.stringify(jobs));
} else {
  for (const [name, code, input, expected] of jobs) {
    const run = spawnSync(process.env.PYTHON || 'python3', ['-I', '-c', code], { input, encoding: 'utf8', timeout: 2000 });
    if (run.status !== 0 || run.stdout !== expected) {
      failures.push({ name, input, expected, actual: run.stdout, stderr: run.stderr });
    }
  }
  console.log(JSON.stringify(counts));
  for (const failure of failures) console.error(JSON.stringify(failure));
  if (failures.length) process.exitCode = 1;
}
