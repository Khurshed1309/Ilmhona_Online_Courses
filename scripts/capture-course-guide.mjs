// Real application screenshots on a disposable local CI installation.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';
import { chromium } from 'playwright';

const origin = new URL(process.env.STEP_PROGRESS_TEST_ORIGIN ?? 'http://127.0.0.1:3100');
const local = ['localhost','127.0.0.1'];
assert(local.includes(origin.hostname) && origin.protocol === 'http:' && !origin.username && !origin.password);
for (const key of ['DATABASE_URL','DATABASE_URL_UNPOOLED']) assert(local.includes(new URL(process.env[key]).hostname));
const db = new PrismaClient();
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
const page = await context.newPage();
page.setDefaultTimeout(30_000);
const password = randomBytes(20).toString('hex');
const email = 'guide-' + randomBytes(8).toString('hex') + '@example.test';
let user;
const route = '/student/lesson/python-265081?step=';
const go = (pathname, target = page) => target.goto(new URL(pathname, origin).href);
const workspace = () => page.locator('[aria-label="Рабочая область кода"]');
const capture = async (name, target = page) => {
  await target.evaluate(() => document.fonts.ready);
  const bytes = await target.screenshot({ type: 'jpeg', quality: 78, animations: 'disabled' });
  await mkdir('guide-screenshots', { recursive: true });
  await writeFile('guide-screenshots/' + name, bytes);
  // Export only generated screenshots; no cookies, credentials or DB contents.
  const encoded = bytes.toString('base64');
  const chunks = encoded.match(/.{1,6000}/g);
  chunks.forEach((chunk, index) => console.log('ILMHONA_GUIDE_ASSET ' + name + ' ' + index + '/' + chunks.length + ' ' + chunk));
  console.log('Captured ' + name + ' (' + bytes.length + ' bytes)');
};
try {
  user = await db.user.create({ data: { email, name: 'Ученик', role: 'STUDENT', passwordHash: await bcrypt.hash(password, 8) } });
  await go('/login');
  await page.getByLabel('Электронная почта', { exact: true }).fill(email);
  await page.getByLabel('Пароль', { exact: true }).fill(password);
  await Promise.all([
    page.waitForURL(url => url.pathname === '/student/dashboard'),
    page.getByRole('button', { name: 'Войти', exact: true }).click(),
  ]);
  await go('/student/course?course=python-lvl-0');
  await page.getByRole('heading', { name: 'Разделы курса', exact: true }).waitFor();
  await page.getByRole('link', { name: /Как пользоваться Ilmhona/ }).waitFor();
  await capture('course.jpg');
  await go(route + '4');
  await page.getByRole('list', { name: 'Шаги урока' }).getByRole('button', { name: /^Шаг 4 ·/ }).waitFor();
  await page.getByRole('button', { name: 'Проверить', exact: true }).waitFor();
  await capture('exercise.jpg');
  await go(route + '15');
  await page.getByRole('button', { name: 'Разделённый экран', exact: true }).click();
  const area = page.locator('textarea[aria-label="Код программы"]');
  if (!await area.count()) {
    await workspace().locator('summary[aria-label="Настройки редактора"]').click();
    await workspace().getByRole('button', { name: 'Текстовый редактор', exact: true }).click();
  }
  await area.fill('a = int(input())\nb = int(input())\nprint(min(a, b))');
  await workspace().getByRole('button', { name: 'Запустить', exact: true }).click();
  await workspace().getByRole('region', { name: 'Консоль', exact: true }).waitFor();
  await page.waitForFunction(() => !document.querySelector('[aria-label="Рабочая область кода"] button[title^="Запустить"]')?.disabled, null, { timeout: 60000 });
  await capture('editor.jpg');
  await workspace().getByRole('button', { name: 'Проверить', exact: true }).click();
  await workspace().getByText(/^Принято/).waitFor({ timeout: 90000 });
  await capture('results.jpg');
  await go('/student/progress');
  await page.getByText(/Последние отправки/i).first().waitFor();
  await capture('progress.jpg');
  // Guest screenshot is optional until it is reviewed and added to the guide.
  if (process.env.CAPTURE_GUEST_GUIDE === '1') {
    const guest = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
    const guestPage = await guest.newPage();
    await go(route + '15', guestPage);
    await guestPage.locator('aside[aria-label="Гостевой режим"]').waitFor();
    await guestPage.getByRole('button', { name: 'Разделённый экран', exact: true }).click();
    await guestPage.locator('[aria-label="Рабочая область кода"]').getByRole('button', { name: 'Войти и продолжить', exact: true }).waitFor();
    await capture('guest.jpg', guestPage);
    await guest.close();
  }
} finally {
  await browser.close();
  if (user) await db.user.delete({ where: { id: user.id } });
  await db.$disconnect();
}
