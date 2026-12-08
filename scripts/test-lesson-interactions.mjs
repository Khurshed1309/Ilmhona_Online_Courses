// Run against a local seeded Ilmhona instance with Playwright and Chromium installed.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { modules } = require('../src/data/python-course');
const origin = new URL(process.env.ILMHONA_TEST_URL || 'http://localhost:3012');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname), 'Use a disposable local database.');
const { chromium } = await import(process.env.ILMHONA_PLAYWRIGHT || 'playwright');
const packaged = process.env.ILMHONA_CHROMIUM_HELPER ? (await import(process.env.ILMHONA_CHROMIUM_HELPER)).default : null;
const browser = await chromium.launch(packaged ? { executablePath: await packaged.executablePath(), args: packaged.args } : {});
const first = modules[0].lessons[0];
const path = '/student/lesson/' + first.id;
const lessonApi = '**/api/course/lesson/' + first.id;
const correctQuiz = first.steps.find(step => step.quizData?.length === 1 && step.quizData[0].multiple);
const code = first.steps.find(step => step.stepType === 'CODE_PRACTICE');
const otherTask = first.steps.find(step => step.stepType === 'CODE_PRACTICE' && step !== code);

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.startsWith('ilmhona-draft:')) throw new DOMException('Test: unavailable draft storage', 'SecurityError');
      return original.call(this, key, value);
    };
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const registered = await context.request.post(new URL('/api/auth/register', origin).href, {
    data: { name: 'Проверка урока', login: 'lesson-' + randomBytes(8).toString('hex'), password: randomBytes(24).toString('hex') },
  });
  assert.equal(registered.status(), 200);

  await page.route(lessonApi, route => route.fulfill({ status: 503, json: { error: 'Урок временно недоступен.' } }), { times: 1 });
  await page.goto(new URL(path, origin).href);
  await page.getByRole('heading', { name: 'Урок временно недоступен.' }).waitFor();
  await page.getByRole('button', { name: 'Повторить', exact: true }).click();

  const steps = page.getByRole('list', { name: 'Шаги урока' });
  const stepButton = index => steps.getByRole('button', { name: new RegExp('^Шаг ' + (index + 1) + ' ·') });
  const select = step => stepButton(first.steps.indexOf(step)).click();
  await stepButton(0).waitFor();
  assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--motion-panel').trim()), '0ms');
  let release;
  let started;
  const held = new Promise(resolve => { release = resolve; });
  const observed = new Promise(resolve => { started = resolve; });
  await page.route('**/api/student/step-complete', async route => {
    started();
    await held;
    await route.continue();
  }, { times: 1 });
  await stepButton(0).click();
  const saved = page.waitForResponse(response => response.url().endsWith('/step-complete'));
  await page.getByRole('button', { name: 'Дальше', exact: true }).click();
  await observed;
  await stepButton(2).tap();
  release();
  assert.equal((await saved).status(), 200);
  await stepButton(2).getAttribute('aria-current').then(value => assert.equal(value, 'step'));
  await page.getByRole('radio').first().waitFor();
  assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
  assert.match(await stepButton(0).getAttribute('aria-label'), /пройден/);

  await select(correctQuiz);
  const question = correctQuiz.quizData[0];
  for (const index of question.correctIndexes) await page.getByRole('checkbox').nth(index).check();
  await page.getByRole('button', { name: 'Проверить', exact: true }).tap();
  await page.getByText(/1 из 1 верно/).waitFor();
  await select(code);
  await select(correctQuiz);
  await page.getByRole('checkbox').first().waitFor();
  assert.equal(await page.getByRole('checkbox').count(), question.options.length);
  assert.equal(await page.getByRole('checkbox').first().isDisabled(), true);
  assert.equal(await page.getByText('Верно', { exact: true }).count(), 0);

  await select(code);
  const editorMode = page.getByRole('button', { name: 'Код', exact: true });
  await editorMode.tap();
  const editor = page.getByRole('textbox', { name: 'Код программы' });
  await editor.fill('print()');
  await page.getByRole('button', { name: 'Запустить', exact: true }).tap();
  await page.getByText('Пустых строк: 1').waitFor();
  await select(otherTask);
  await page.getByRole('button', { name: 'Результат', exact: true }).tap();
  assert.equal(await page.getByText('Пустых строк: 1').count(), 0);
  await select(code);
  await editorMode.tap();
  assert.equal(await editor.inputValue(), 'print()');

  await editor.fill('print(input()); print(input())');
  await page.getByRole('button', { name: /^Ввод/ }).tap();
  await page.getByLabel('Данные для запуска').selectOption('custom');
  await page.getByLabel('Свои входные данные').fill('первая\nвторая');
  await page.getByRole('button', { name: 'Запустить', exact: true }).tap();
  const consolePanel = page.getByRole('region', { name: 'Консоль' });
  await consolePanel.locator('pre').filter({ hasText: 'вторая' }).waitFor();
  assert.equal(await consolePanel.locator('pre').first().textContent(), 'первая\nвторая\n');
  await editorMode.tap();

  await editor.fill('');
  await select(otherTask);
  await select(code);
  await editorMode.tap();
  assert.equal(await editor.inputValue(), '');

  await editor.fill(code.solutionCode);
  let releaseSubmit;
  let submitStarted;
  const submitHeld = new Promise(resolve => { releaseSubmit = resolve; });
  const submitObserved = new Promise(resolve => { submitStarted = resolve; });
  await page.route('**/api/code/submit', async route => {
    submitStarted();
    await submitHeld;
    await route.continue();
  }, { times: 1 });
  const submission = page.waitForResponse(response => response.url().endsWith('/code/submit'));
  await page.getByRole('button', { name: 'Проверить', exact: true }).tap();
  await submitObserved;
  await select(otherTask);
  releaseSubmit();
  assert.equal((await submission).status(), 200);
  await page.waitForFunction(index => document.querySelectorAll('ol[aria-label="Шаги урока"] button')[index]?.getAttribute('aria-label')?.includes('пройден'), first.steps.indexOf(code));
  await page.getByRole('button', { name: 'Содержание курса' }).tap();
  await page.getByRole('dialog').getByText('3/13', { exact: true }).waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  assert.deepEqual(errors, []);
  console.log('Lesson regression suite passed: request races, retry, focus, quizzes, draft fallback, blank stdout and outline progress.');
} finally {
  await browser.close();
}
