// Browser regressions for the study workspace. Never run against a live service.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { chromium } from 'playwright';
import { EXAM_DURATION_MS } from '../src/lib/exam.ts';
import lessonAddress from '../src/lib/lesson-address.cjs';

const origin = new URL(process.env.STEP_PROGRESS_TEST_ORIGIN ?? 'http://127.0.0.1:3100');
const local = ['localhost', '127.0.0.1'];
assert(local.includes(origin.hostname) && origin.protocol === 'http:' && !origin.username && !origin.password);
const databaseUrls = ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'].map(key => new URL(process.env[key]));
assert(databaseUrls.every(url => local.includes(url.hostname) && ['postgresql:', 'postgres:'].includes(url.protocol)),
  'Browser tests require a disposable local database');
assert.equal(databaseUrls[0].host + databaseUrls[0].pathname, databaseUrls[1].host + databaseUrls[1].pathname);

const db = new PrismaClient();
const browser = await chromium.launch({ executablePath: process.env.ILMHONA_TEST_CHROMIUM_PATH });
const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce' });
const page = await context.newPage();
page.setDefaultTimeout(15_000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const path = '/student/lesson/python-265081';
const taskPath = path + '?step=15';
const taskName = 'Наименьшее из двух чисел';
const nonce = randomBytes(8).toString('hex');
const email = `study-ui-${nonce}@example.test`;
const password = randomBytes(18).toString('hex');
let user;
let releaseSubmit;
const visit = pathname => page.goto(new URL(pathname, origin).href);
const workspace = () => page.locator('[aria-label="Рабочая область кода"]');
const step = number => page.getByRole('list', { name: 'Шаги урока' })
  .getByRole('button', { name: new RegExp(`^Шаг ${number} ·`) });

async function plainEditor() {
  const area = page.locator('textarea[aria-label="Код программы"]');
  if (!await area.count()) {
    await workspace().locator('summary[aria-label="Настройки редактора"]').click();
    await workspace().getByRole('button', { name: 'Текстовый редактор', exact: true }).click();
  }
  await area.waitFor({ state: 'visible' });
  return area;
}

async function assertTextCode(expected) {
  const area = await plainEditor();
  await page.waitForFunction(value => document.querySelector('textarea[aria-label="Код программы"]')?.value === value, expected);
  assert.equal(await area.inputValue(), expected);
}

async function holdSavedSubmission(stepId) {
  const held = new Promise(resolve => { releaseSubmit = resolve; });
  await page.route('**/api/code/submit', async route => {
    const submitted = route.request().postDataJSON();
    assert.equal(submitted.stepId, stepId);
    await held;
    const record = await db.stepProgress.upsert({
      where: { studentId_stepId: { studentId: user.id, stepId } },
      create: { studentId: user.id, stepId, lastCode: submitted.code, isCompleted: true, score: 1 },
      update: { lastCode: submitted.code, isCompleted: true, score: 1 },
    });
    await route.fulfill({ status: 200, json: { status: 'ACCEPTED', score: 1, passedTests: 1, totalTests: 1,
      testResults: [], userCodeUpdatedAt: record.updatedAt.toISOString() } });
  }, { times: 1 });
}

async function startCheck() {
  await Promise.all([
    page.waitForRequest(request => new URL(request.url()).pathname === '/api/code/submit' && request.method() === 'POST'),
    workspace().getByRole('button', { name: 'Проверить', exact: true }).click(),
  ]);
}

try {
  user = await db.user.create({ data: { email, login: 'ui-' + nonce, name: 'Study usability fixture', role: 'STUDENT',
    passwordHash: await bcrypt.hash(password, 8) } });
  const catalog = await (await context.request.get(new URL('/api/course', origin).href)).json();
  const [python] = catalog.courses;
  assert.deepEqual(catalog.courses.map(course => course.slug), ['python-practice']);
  assert.equal(catalog.course.slug, 'python-practice');
  assert(python.lessonCount > 0);
  for (const slug of ['python-lvl-0', 'cpp-for-beginners']) {
    const response = await context.request.get(new URL('/api/course?course=' + slug, origin).href);
    assert.equal(response.status(), 200);
    assert.equal((await response.json()).course.slug, slug, 'Direct course link remains available');
  }

  await visit('/');
  const publicCourse = page.locator('a[href="/student/course?course=python-practice"]');
  await publicCourse.waitFor();
  const editorDemo = page.getByText('Пример вывода', { exact: true });
  assert(await page.getByText('Привет, Амина!', { exact: true }).isVisible());
  await editorDemo.click();
  assert.equal(await page.getByText('Привет, Амина!', { exact: true }).isVisible(), false);
  await page.getByText('Нужно ли устанавливать Python?', { exact: true }).click();
  assert(await page.getByText('Редактор и консоль встроены в урок. Для обучения достаточно браузера.', { exact: true }).isVisible());
  assert.match(await publicCourse.innerText(), new RegExp(`\\b${python.lessonCount}\\s*урок`));
  const hiddenCourseLinks = page.locator('a[href="/student/course?course=cpp-for-beginners"], a[href="/student/course?course=python-lvl-0"]');
  assert.equal(await hiddenCourseLinks.count(), 0);
  await visit('/');
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('href')), '#main-content');
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'main-content');
  await visit('/student/dashboard');
  await page.getByRole('region', { name: 'Гостевой просмотр' }).waitFor();
  assert.equal(await page.getByRole('heading', { name: 'Мой прогресс', exact: true }).count(), 0);
  assert.equal(await page.getByRole('heading', { name: 'Достижения', exact: true }).count(), 0);
  await visit('/student/progress');
  await page.getByRole('heading', { name: 'Войдите, чтобы видеть успеваемость', exact: true }).waitFor();
  assert.equal(await page.getByRole('button', { name: 'Повторить', exact: true }).count(), 0);
  assert.equal(await hiddenCourseLinks.count(), 0);
  await visit('/student/course');
  await page.getByRole('heading', { name: 'Разделы курса', exact: true }).waitFor();
  assert.equal(await hiddenCourseLinks.count(), 0);
  assert.equal(await page.getByRole('navigation', { name: 'Курсы', exact: true }).count(), 0);
  assert.equal(await page.getByText('Новые возможности Python', { exact: true }).count(), 0);

  await visit(path + '?step=2&keep=ok#anchor');
  await step(2).waitFor();
  assert.equal(await step(2).getAttribute('aria-current'), 'step');
  await step(3).click();
  await page.waitForURL(url => url.searchParams.get('step') === '3');
  assert.equal(new URL(page.url()).searchParams.get('keep'), 'ok');
  assert.equal(new URL(page.url()).hash, '#anchor');
  await page.reload();
  await step(3).waitFor();
  assert.equal(await step(3).getAttribute('aria-current'), 'step');
  await page.goBack();
  await page.waitForFunction(() => document.querySelector('button[aria-current="step"]')?.getAttribute('aria-label')?.startsWith('Шаг 2 ·'));
  await page.goForward();
  await page.waitForFunction(() => document.querySelector('button[aria-current="step"]')?.getAttribute('aria-label')?.startsWith('Шаг 3 ·'));

  await visit(taskPath);
  await step(15).waitFor();
  await page.getByRole('heading', { name: taskName, exact: true }).waitFor();
  assert.equal(await page.getByRole('heading', { name: taskName, exact: true }).count(), 1, 'The task title must not be repeated');
  assert.equal(await page.getByText(/0\/21 доступных шагов/).count(), 0);
  await page.getByText(/Пройдено 0 из 21 шаг/).waitFor();
  await workspace().locator('.monaco-editor').waitFor({ state: 'visible' });
  const guestCode = '# draft written before signing in\nprint(42)\n';
  await (await plainEditor()).fill(guestCode);
  await page.reload();
  await assertTextCode(guestCode);
  await workspace().getByText('Войти и продолжить', { exact: true }).click();
  await page.waitForURL(url => url.pathname === '/login');
  assert.equal(new URL(page.url()).searchParams.get('returnTo'), taskPath);
  await page.getByRole('link', { name: 'Зарегистрироваться', exact: true }).click();
  await page.waitForURL(url => url.pathname === '/register');
  assert.equal(new URL(page.url()).searchParams.get('returnTo'), taskPath);
  await page.locator('a[href^="/login?returnTo="]').click();
  await page.waitForURL(url => url.pathname === '/login');
  await page.getByRole('heading', { name: 'Вход', exact: true }).waitFor();
  await page.getByLabel('Логин', { exact: true }).fill('ui-' + nonce);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  const [loginResponse] = await Promise.all([
    page.waitForResponse(response => new URL(response.url()).pathname === '/api/auth/login' && response.request().method() === 'POST'),
    page.getByRole('button', { name: 'Войти', exact: true }).click(),
  ]);
  const loginResult = await loginResponse.json();
  assert.equal(loginResponse.status(), 200, loginResult.error || 'Fixture sign-in failed');
  assert.equal(loginResult.user.id, user.id);
  await page.waitForURL(url => url.pathname === path && url.searchParams.get('step') === '15');
  await assertTextCode(guestCode);

  await workspace().locator('summary[aria-label="Настройки редактора"]').click();
  await workspace().getByRole('button', { name: 'На весь экран', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Рабочая область кода', exact: true });
  await dialog.waitFor();
  for (const name of ['Запустить', 'Проверить', 'Выйти из полноэкранного режима']) {
    const control = dialog.getByRole('button', { name, exact: true });
    assert(await control.evaluate(element => {
      const box = element.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
      return Boolean(hit && (element === hit || element.contains(hit)));
    }), `${name} must not be covered by the lesson header`);
  }
  await dialog.getByRole('button', { name: 'Ввод', exact: true }).click();
  await dialog.getByRole('region', { name: 'Ввод', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await dialog.getByRole('region', { name: 'Консоль', exact: true }).isVisible(), false);
  await dialog.getByRole('button', { name: 'Консоль', exact: true }).click();
  await dialog.getByRole('region', { name: 'Консоль', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await dialog.getByRole('region', { name: 'Ввод', exact: true }).isVisible(), false);
  await dialog.getByRole('button', { name: 'Свернуть нижнюю панель', exact: true }).click();
  assert.equal(await dialog.getByRole('region', { name: 'Консоль', exact: true }).isVisible(), false);
  await dialog.getByRole('button', { name: 'Запустить', exact: true }).focus();
  await page.keyboard.press('Shift+Tab');
  assert(await dialog.evaluate(element => element.contains(document.activeElement)), 'Fullscreen keyboard focus stays inside the editor');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  await assertTextCode(guestCode);

  const lesson = (await (await context.request.get(new URL('/api/course/lesson/python-265081', origin).href)).json()).lesson;
  const task = lesson.steps[14];
  assert.equal(task.title, taskName);
  await holdSavedSubmission(task.id);
  await startCheck();
  let localCode = '# edited while the submitted version is being checked\nprint(99)\n';
  await (await plainEditor()).fill(localCode);
  await page.getByText('Проверяется предыдущая версия кода', { exact: true }).waitFor();
  releaseSubmit();
  await page.getByText('Код изменён после проверки', { exact: true }).waitFor();
  await (await plainEditor()).fill(guestCode);
  await workspace().getByText(/^Принято/).waitFor();
  await (await plainEditor()).fill(localCode);
  await page.getByText('Код изменён после проверки', { exact: true }).waitFor();

  const conflict = page.getByRole('region', { name: 'Выбор версии кода', exact: true });
  await step(16).click();
  await step(15).click();
  await assertTextCode(localCode);
  assert.equal(await conflict.count(), 0, 'Returning to the step must use the latest saved server version');
  await page.reload();
  await assertTextCode(localCode);
  assert.equal(await conflict.count(), 0, 'An own submission must not create a conflict after reloading');

  const delayedSubmittedCode = localCode;
  await holdSavedSubmission(task.id);
  await startCheck();
  await step(16).click();
  await step(15).click();
  localCode = '# newer edits after leaving and reopening the submitted step\nprint(101)\n';
  await (await plainEditor()).fill(localCode);
  const delayedResponse = page.waitForResponse(response => new URL(response.url()).pathname === '/api/code/submit');
  releaseSubmit();
  await (await delayedResponse).finished();
  await page.waitForFunction(({ key, expected }) => {
    try { return JSON.parse(localStorage.getItem(key) || 'null')?.baseCode === expected; }
    catch { return false; }
  }, { key: `ilmhona-draft:${user.id}:${task.id}`, expected: delayedSubmittedCode });
  await assertTextCode(localCode);
  await page.reload();
  await assertTextCode(localCode);
  assert.equal(await conflict.count(), 0, 'A late response must preserve edits made by the remounted editor');

  const serverCode = '# submitted from another device\nprint(123)\n';
  await db.stepProgress.update({ where: { studentId_stepId: { studentId: user.id, stepId: task.id } }, data: { lastCode: serverCode } });
  await page.reload();
  await conflict.waitFor();
  await conflict.getByRole('button', { name: 'Восстановить черновик', exact: true }).click();
  await assertTextCode(localCode);
  await page.reload();
  await assertTextCode(localCode);
  assert.equal(await conflict.count(), 0, 'An explicit choice must resolve this version conflict');
  const latestCode = serverCode + '# a later server edit\n';
  await db.stepProgress.update({ where: { studentId_stepId: { studentId: user.id, stepId: task.id } }, data: { lastCode: latestCode } });
  await page.reload();
  await conflict.waitFor();
  await conflict.getByRole('button', { name: 'Оставить последнюю отправку', exact: true }).click();
  await assertTextCode(latestCode);

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await visit('/student/dashboard');
    await page.getByRole('heading', { name: 'Мои курсы', exact: true }).waitFor();
    await page.getByRole('heading', { name: 'Учебная активность', exact: true }).waitFor();
    assert.equal(await page.getByRole('list', { name: 'Календарь активности' }).getByRole('listitem').count(), 28);
    const cards = page.locator('section[aria-labelledby="my-courses"] a[href^="/student/course?course="]');
    assert.deepEqual(await cards.evaluateAll(elements => elements.map(element => element.getAttribute('href'))),
      ['/student/course?course=python-practice']);
    assert(await cards.evaluateAll(elements => elements.every(element => {
      const { left, right } = element.getBoundingClientRect();
      return left >= -1 && right <= document.documentElement.clientWidth + 1;
    })), `Course cards stay within the viewport at ${width}px`);
    await visit(taskPath);
    await step(15).waitFor();
    const mobileEditor = workspace().getByRole('textbox', { name: 'Код программы', exact: true });
    await mobileEditor.fill('# narrow viewport draft');
    assert.equal(await mobileEditor.inputValue(), '# narrow viewport draft');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), true,
      `No horizontal document overflow at ${width}px`);
    const wordmark = page.getByRole('link', { name: 'Ilmhona · мои курсы', exact: true });
    assert.ok((await wordmark.boundingBox())?.height >= 44, 'The logo has a touch-friendly link');
    assert.equal(await page.getByLabel('Настройки урока', { exact: true }).count(), 0);
    const controls = await page.locator('header a:not(.skip-link), header button, header summary').evaluateAll(elements => elements
      .map(element => element.getBoundingClientRect()).filter(box => box.width && box.height)
      .map(box => ({ left: box.left, right: box.right, width: box.width })));
    assert(controls.length >= 4);
    assert(controls.every(box => box.left >= -1 && box.right <= width + 1), `Lesson header controls fit at ${width}px`);
  }
  const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  try {
    const phone = await mobile.newPage();
    await phone.goto(new URL(taskPath, origin).href);
    const editor = phone.getByRole('textbox', { name: 'Код программы', exact: true });
    await editor.tap();
    await phone.keyboard.insertText('# touch draft');
    assert((await editor.inputValue()).includes('# touch draft'));
    assert.equal(await phone.locator('.monaco-editor').count(), 0);
  } finally {
    await mobile.close();
  }
  const coursePath = '/student/course?course=python-practice';
  const intro = await db.module.findFirstOrThrow({
    where: { courseId: 'stepik-58852-course', weekNumber: 1 },
    include: { lessons: { where: { orderIndex: { gte: 0 } }, include: { steps: { where: { orderIndex: { gte: 0 } } } } } },
  });
  await db.stepProgress.createMany({ data: intro.lessons.flatMap(lesson => lesson.steps).map(step => ({
    studentId: user.id, stepId: step.id, isCompleted: true, score: step.maxScore,
  })), skipDuplicates: true });
  await visit(coursePath);
  await page.locator('#week-1[data-state="done"]').getByText('Пройден', { exact: true }).first().waitFor();
  await page.locator('#week-4[data-state="current"]').getByText('Текущий раздел', { exact: true }).waitFor();
  assert.notEqual(await page.locator('#week-1 h2 button').evaluate(el => getComputedStyle(el).backgroundColor),
    await page.locator('#week-4 h2 button').evaluate(el => getComputedStyle(el).backgroundColor));

  const final = await db.module.findFirstOrThrow({
    where: { courseId: 'stepik-58852-course', weekNumber: 3, description: 'Проверочная работа' },
    include: { lessons: { where: { orderIndex: { gte: 0 } }, orderBy: { orderIndex: 'asc' } } },
  });
  await visit(lessonAddress.lessonHref(final.lessons[0].id));
  const startFinal = page.getByRole('button', { name: 'Начать итоговую работу', exact: true });
  await startFinal.waitFor();
  await startFinal.click();
  const clock = page.getByRole('timer', { name: 'До окончания итоговой работы' });
  await clock.waitFor();
  assert.match((await clock.textContent()) ?? '', /^(04:00:00|03:59:[0-5]\d)$/);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth));
  const attemptKey = { studentId_moduleId: { studentId: user.id, moduleId: final.id } };
  const original = await db.examAttempt.findUniqueOrThrow({ where: attemptKey });
  await visit(lessonAddress.lessonHref(final.lessons[1].id));
  await clock.waitFor();
  assert.deepEqual(await db.examAttempt.findUniqueOrThrow({ where: attemptKey }), original);

  const deadline = new Date(Date.now() + 3500);
  await db.examAttempt.update({ where: attemptKey,
    data: { startedAt: new Date(deadline.getTime() - EXAM_DURATION_MS), expiresAt: deadline } });
  await page.reload();
  await clock.waitFor();
  await page.getByText(/Время вышло. Попытка закрыта/).waitFor();
  assert.equal(await startFinal.count(), 0);
  await visit(coursePath);
  await page.locator('#week-3[data-state="expired"]').getByText(/Время вышло/).waitFor();
  assert.deepEqual(errors, []);
  console.log('Study usability passed: guest handoff, versioned drafts, stale results, fullscreen, navigation, catalog and narrow layouts.');
} catch (error) {
  console.error('Study UI failure context:', JSON.stringify({
    url: page.url(),
    headings: await page.locator('h1, h2').allTextContents().catch(() => []),
    alerts: await page.getByRole('alert').allTextContents().catch(() => []),
    pageErrors: errors,
  }));
  throw error;
} finally {
  releaseSubmit?.();
  await page.unrouteAll({ behavior: 'wait' });
  await browser.close();
  if (user) await db.user.delete({ where: { id: user.id } });
  await db.$disconnect();
}
