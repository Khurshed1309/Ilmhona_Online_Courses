import assert from 'node:assert/strict';
import { test } from 'node:test';
import { studyDay, summarizeActivity } from '../src/lib/study-activity.ts';
import { toCsv } from '../src/lib/csv.ts';
import { readJson, RequestBodyTooLarge } from '../src/lib/request-json.ts';
import { pythonDiagnostic } from '../src/lib/python-diagnostic.ts';
import { buildRevision } from '../prisma/seed-stepik.js';
import { readFileSync } from 'node:fs';

test('activity uses the local study day and retains a streak through yesterday', () => {
  assert.equal(studyDay(new Date('2026-12-01T19:00:00Z')), '2026-12-02');
  assert.equal(studyDay(new Date('2026-12-01T18:59:59Z')), '2026-12-01');
  const activity = summarizeActivity([
    { date: '2026-11-30', steps: 0, submissions: 1 },
    { date: '2026-12-01', steps: 2, submissions: 0 },
  ], '2026-12-02');
  assert.equal(activity.streak, 2);
  assert.equal(activity.calendar.length, 28);
  assert.deepEqual(activity.today, { date: '2026-12-02', steps: 0, submissions: 0, today: true });
  assert.equal(summarizeActivity([], '2026-12-02').streak, 0);
});

test('CSV encodes quoting and treats formula-like names as text', () => {
  assert.equal(toCsv([['=placeholder', '  @example', 'Name, "quoted"', 10]]),
    '\uFEFF"\'=placeholder","\'  @example","Name, ""quoted""","10"\r\n');
});

test('body limit applies before parsing and to streamed bytes', async () => {
  const request = body => new Request('http://localhost/path', { method: 'POST', body });
  assert.deepEqual(await readJson(request('{"value":"А"}'), 40), { value: 'А' });
  await assert.rejects(readJson(request('{"value":"too long"}'), 4), RequestBodyTooLarge);
  await assert.rejects(readJson(request('{'), 20), SyntaxError);
});

test('Python diagnostics recognise the exception, with original text shown elsewhere', () => {
  assert.match(pythonDiagnostic('Traceback\nEOFError: EOF when reading a line'), /количество строк/);
  assert.match(pythonDiagnostic('File "main.py"\nSyntaxError: invalid syntax'), /скобки/);
  assert.equal(pythonDiagnostic('unrecognised error'), null);
});

test('the published revision has 64 non-empty lessons and valid hint targets', () => {
  const revision = buildRevision();
  const visible = revision.lessons.filter(lesson => lesson.orderIndex >= 0);
  assert.equal(visible.length, 64);
  for (const lesson of visible) {
    assert.ok(lesson.title.trim(), lesson.id);
    const steps = revision.steps.filter(step => step.lessonId === lesson.id && step.orderIndex >= 0);
    assert.ok(steps.length, lesson.id);
    assert.equal(new Set(steps.map(step => step.orderIndex)).size, steps.length, lesson.id);
  }
  const hints = JSON.parse(readFileSync(new URL('../src/data/stepik-58852/practice-hints.json', import.meta.url)));
  for (const [id, messages] of Object.entries(hints)) {
    assert.ok(revision.steps.some(step => step.id === id && step.stepType === 'CODE_PRACTICE' && step.orderIndex >= 0), id);
    assert.ok(messages.length >= 2 && messages.every(message => message.trim()), id);
  }
});
