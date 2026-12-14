const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { buildBrowserRevision } = require('./stepik-browser-revision.cjs');
const key = '12:34:1';
const common = { lesson_id: 12, unit_id: 34, position: 1 };
const config = { id: 91, slug: 'stepik-python-91' };
const data = { format: 'ilmhona-stepik-visible-html-v1', course_id: 91, sections: ['1. Module'],
  lessons: [{...common, section_title: '1. Module', label: '1.1 Lesson', expected_step_count: 1}],
  steps: [{ ...common, content_html: '<p>Task</p><script>throw 123</script>' }],
  browser_repair: { records: [{ ...common, type: 'choice-single', options: [{text:'A'}, {text:'B'}] }] } };
function build(data, overrides) {
  const bytes = Buffer.from(JSON.stringify(data));
  const captureDigest = createHash('sha256').update(bytes).digest('hex');
  return buildBrowserRevision({ ...config, captureDigest }, bytes, { captureDigest, steps: overrides ?? {} });
}
const first = build(data);
assert.equal(first.steps[0].maxScore, 0);
assert.equal(first.steps[0].content, '<p>Task</p>');
const verified = build(data, { [key]: { accepted: [[0]] } });
assert.equal(verified.steps[0].id, first.steps[0].id);
assert.equal(verified.steps[0].maxScore, 1);
assert.equal(JSON.parse(verified.steps[0].quizData).gradingOrigin, 'ilmhona');
assert.throws(() => build(data, { [key]: { accepted: [[2]] } }));
assert.throws(() => build(data, { orphan: {} }));
const code = structuredClone(data);
Object.assign(code.browser_repair.records[0], { type:'code', editor:{ text:'sensitive student draft' } });
assert.doesNotMatch(JSON.stringify(build(code)), /sensitive student draft/);
const missing = structuredClone(data);
missing.browser_repair.records = [];
assert.throws(() => build(missing));
const duplicate = structuredClone(data);
duplicate.steps.push(duplicate.steps[0]);
assert.throws(() => build(duplicate));
console.log('Browser capture identity, sanitization, draft exclusion and grading checks passed.');

assert.throws(() => buildBrowserRevision({...config, captureDigest:"0".repeat(64)}, Buffer.from(JSON.stringify(data))));
const wrongOutline = structuredClone(data);
wrongOutline.lessons[0].label = '9.1 Invalid';
assert.throws(() => build(wrongOutline));
const second = structuredClone(data);
second.lessons[0].expected_step_count = 2;
second.steps.push({ ...second.steps[0], position: 2 });
second.browser_repair.records.push({ ...second.browser_repair.records[0], position: 2 });
const separate = build(second);
assert.equal(new Set(separate.steps.map(s => s.id)).size, 2);
