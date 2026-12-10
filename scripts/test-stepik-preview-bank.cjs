const assert = require('node:assert/strict');
const {previewBank} = require('./stepik-preview-bank.cjs');
const config = {id: 123, archiveDigest: 'test-revision'};
function database(ready, rows) {
  let n = 0;
  return { $queryRaw: async (_query, ...parameters) => {
    if (!n++) return [{ready}];
    assert.deepEqual(parameters, [config.id, config.archiveDigest]);
    return rows;
  }};
}
(async () => {
  assert.equal(await previewBank(database(false), config), undefined);
  assert.equal(await previewBank(database(true, []), config), undefined);
  const fixture = {adapted: true};
  const result = JSON.parse(await previewBank(database(true, [{step_id: 12, kind:'interactions', payload:fixture}]), config));
  assert.equal(result.courseId, config.id);
  assert.deepEqual(result.interactions['12'], fixture);
  await assert.rejects(previewBank(database(true, [{step_id:12,kind:'other',payload:{}}]),config));
})().catch(error => {console.error(error.message);process.exitCode=1;});
