import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
const origin = process.env.STEP_PROGRESS_TEST_ORIGIN ?? 'http://127.0.0.1:3100';
assert(['localhost', '127.0.0.1'].includes(new URL(origin).hostname));
const dbUrl = new URL(process.env.DATABASE_URL);
assert(['localhost', '127.0.0.1'].includes(dbUrl.hostname) && dbUrl.pathname === '/rewardsqa');
assert.equal(process.env.DATABASE_URL_UNPOOLED, process.env.DATABASE_URL);
const { chromium } = await import(process.env.ILMHONA_PLAYWRIGHT || 'playwright');
const binary = process.env.ILMHONA_CHROMIUM_HELPER
  ? (await import(process.env.ILMHONA_CHROMIUM_HELPER)).default
  : null;
const db = new PrismaClient();
const password = randomBytes(24).toString('hex');
for (const [id, login] of [
  ['s', 'student-qa'],
  ['t', 'teacher-qa'],
])
  await db.user.update({ where: { id }, data: { login, passwordHash: await bcrypt.hash(password, 8) } });
const browser = await chromium.launch(
  binary ? { executablePath: await binary.executablePath(), args: binary.args } : {},
);
try {
  for (const width of [390, 1440]) {
    for (const [login, paths] of [
      ['student-qa', ['/student/rating', '/student/dashboard', '/student/attempts']],
      ['teacher-qa', ['/teacher/groups', '/teacher/studio']],
    ]) {
      const ctx = await browser.newContext({ viewport: { width, height: 850 } });
      const res = await ctx.request.post(origin + '/api/auth/login', { data: { login, password } });
      assert.equal(res.status(), 200);
      const p = await ctx.newPage();
      for (const path of paths) {
        const r = await p.goto(origin + path);
        assert.equal(r.status(), 200, path);
        await p.locator('h1').first().waitFor();
        assert.equal(new URL(p.url()).pathname, path);
        if (path.endsWith('rating')) {
          assert.match(await p.locator('main').innerText(), /50/);
          const start = performance.now();
          const gets = await Promise.all(
            Array.from({ length: 16 }, () => ctx.request.get(origin + '/student/rating?period=7')),
          );
          assert(gets.every((r) => r.ok()));
          console.log(
            '16 parallel authenticated rating requests at ' +
              width +
              'px, ' +
              Math.round(performance.now() - start) +
              ' ms total',
          );
          const denied = await ctx.request.get(origin + '/api/teacher/groups/report');
          assert.equal(denied.status(), 403);
        }
        if (path.endsWith('groups') && width === 390) {
          await p.getByLabel('Название новой группы').fill('Browser QA');
          await p.getByRole('button', { name: 'Создать группу' }).click();
          await p.getByText('Изменения сохранены.').waitFor();
        }
        if (path.endsWith('studio') && width === 1440) {
          await p.getByText('Создать курс', { exact: true }).click();
          const create = p.locator('form').filter({ has: p.locator('input[value="course"]') });
          await create.getByLabel('Название', { exact: true }).fill('Практика QA');
          await create.getByRole('button').click();
          await p.getByRole('heading', { name: 'Практика QA' }).waitFor();
          for (const [toggle, action, title] of [
            ['Добавить раздел', 'module', 'Основы'],
            ['Добавить урок', 'lesson', 'Первый урок'],
            ['Добавить шаг', 'step', 'Приветствие'],
          ]) {
            if (action === 'step') await p.getByText('Первый урок', { exact: true }).click();
            await p.getByText(toggle, { exact: true }).click();
            const form = p
              .locator('form')
              .filter({ has: p.locator('input[name="action"][value="' + action + '"]') });
            await form.getByLabel('Название', { exact: true }).fill(title);
            if (action === 'step')
              await form.getByLabel('Содержание (Markdown)').fill('Проверка форматирования');
            await form.getByRole('button', { name: 'Сохранить' }).click();
            await p.waitForLoadState('networkidle');
          }
          await p.getByRole('button', { name: 'Опубликовать курс' }).click();
          await p.getByText('Опубликован', { exact: true }).waitFor();
          assert.equal(await db.stepEdition.count(), 1);
        }
        if (path.endsWith('dashboard')) {
          const lesson = await ctx.request.get(origin + '/api/course/lesson/python-294243');
          assert.equal(lesson.status(), 200);
          assert.match(await lesson.text(), /"rewardPoints":/);
        }
        assert(
          await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
          path + ' overflow ' + width,
        );
      }
      await ctx.close();
    }
  }
  console.log('PASS Chromium: login, rating, dashboard, groups, create group and studio at 390 and 1440');
} finally {
  await browser.close();
  await db.$disconnect();
}
