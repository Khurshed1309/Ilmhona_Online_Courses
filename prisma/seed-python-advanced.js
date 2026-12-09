const assert = require('node:assert/strict');
const { writeFileSync } = require('node:fs');
const { join } = require('node:path');
const { buildRevision, importRevision, assertPreviewDatabase } = require('../scripts/import-stepik.cjs');
const config = require('../src/data/stepik-68343/import.json');
const data = join(__dirname, '../src/data/stepik-68343');
const sourceUrl = 'https://stepik.org/course/68343/syllabus';

function buildAdvancedRevision() {
  return buildRevision(config, data, {
    guide: require('../src/data/stepik-68343/editorial-guide.json'),
    codeGraders: require('../src/data/stepik-68343/code-graders.json'),
    interactiveGraders: require('../src/data/stepik-68343/interactions.json'),
  });
}

async function seedAdvanced(prisma) {
  assertPreviewDatabase(process.env);
  return importRevision(prisma, config, buildAdvancedRevision(), true);
}

if (require.main === module) {
  const [action, ...args] = process.argv.slice(2);
  if (action === '--preview') {
    assertPreviewDatabase(process.env);
    const { PrismaClient } = require('@prisma/client');
    const database = new PrismaClient();
    seedAdvanced(database).then(revision => console.log(`${revision.lessons.length} уроков, ${revision.steps.length} шагов импортировано`))
      .catch(error => { console.error(error); process.exitCode = 1; })
      .finally(() => database.$disconnect());
  } else {
    assert.equal(action, '--audit');
    const { modules, lessons, steps, inventory, media } = buildAdvancedRevision();
    const [inventoryPath, mediaPath] = args;
    const summary = { modules: modules.length, importedLessons: lessons.length, importedSteps: steps.length,
      states: inventory.reduce((counts, entry) => ({ ...counts, [entry.state]: (counts[entry.state] ?? 0) + 1 }), {}) };
    if (inventoryPath) writeFileSync(inventoryPath, JSON.stringify({ sourceUrl, summary, inventory }, null, 2) + '\n');
    if (mediaPath) writeFileSync(mediaPath, JSON.stringify(media, null, 2) + '\n');
    console.log(summary);
  }
}

module.exports = { buildAdvancedRevision, seedAdvanced, assertPreviewDatabase };
