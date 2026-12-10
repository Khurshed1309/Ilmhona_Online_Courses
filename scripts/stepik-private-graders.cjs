const { fixtureSize } = require('./python-fixtures.cjs');
const assert = require('node:assert/strict');
const { outputProperties } = require('../src/lib/python-output-properties.cjs');
const { validateFunctionName, validateExerciseVariables, validateResultFile } = require('./python-function-exercise.cjs');

function loadPrivateGraders(raw, config) {
  if (!raw) return { code: {}, interactions: {} };
  // Do not include the input or the parser's excerpt in startup logs.
  let bundle;
  try {
    bundle = JSON.parse(raw);
  } catch {
    throw new Error('Некорректный формат закрытого банка проверок Stepik');
  }
  assert.ok(bundle?.version === 1 && bundle.courseId === config.id && bundle.archiveDigest === config.archiveDigest,
    'Закрытый банк относится к другой редакции курса');
  for (const records of [bundle.code, bundle.interactions]) {
    assert.ok(records && typeof records === 'object' && !Array.isArray(records), 'Некорректный раздел закрытого банка');
    assert.ok(Object.keys(records).every(id => /^[1-9]\d*$/.test(id)), 'Некорректный ID в закрытом банке');
  }
  for (const record of Object.values(bundle.code)) {
    assert.ok(typeof record?.solution === 'string' && record.solution.trim() && Buffer.byteLength(record.solution) <= 65536,
      'Некорректный эталон в закрытом банке');
    assert.ok(Array.isArray(record.tests) && record.tests.length >= 2 && record.tests.every(pair =>
      Array.isArray(pair) && (pair.length === 2 || pair.length === 3) &&
      typeof pair[0] === 'string' && typeof pair[1] === 'string'), 'Некорректный закрытый тест');
    for (const [, , fixtures] of record.tests) if (fixtures !== undefined) fixtureSize(fixtures);
    if (record.functionName !== undefined) validateFunctionName(record.functionName);
    if (record.exerciseVariables !== undefined) {
      assert.equal(record.functionName, undefined);
      validateExerciseVariables(record.exerciseVariables);
    }
    if (record.outputProperty !== undefined) assert.ok(outputProperties.has(record.outputProperty), 'Unknown Python output property');
    if (record.resultFile !== undefined) {
      assert.ok(record.functionName);
      validateResultFile(record.resultFile);
    }
    assert.ok(record.useLessonFiles === undefined || typeof record.useLessonFiles === 'boolean');
    if (record.timeLimitMs !== undefined) assert.ok(Number.isInteger(record.timeLimitMs) && record.timeLimitMs >= 250 && record.timeLimitMs <= 8000);
    if (record.comparison !== undefined) {
      const { numericAbsoluteTolerance, ignoreEmptyArtifact, ignoreFinalSpace, normalizeHorizontalSpace, compareListTokens, codeRules } = record.comparison;
      assert.ok(numericAbsoluteTolerance === undefined || (Number.isFinite(numericAbsoluteTolerance) && numericAbsoluteTolerance >= 0 && numericAbsoluteTolerance <= 1e-6));
      assert.ok(ignoreEmptyArtifact === undefined || typeof ignoreEmptyArtifact === 'boolean');
      assert.ok(ignoreFinalSpace === undefined || typeof ignoreFinalSpace === 'boolean');
      assert.ok(normalizeHorizontalSpace === undefined || typeof normalizeHorizontalSpace === 'boolean');
      assert.ok(compareListTokens === undefined || typeof compareListTokens === 'boolean');
      assert.ok(codeRules === undefined || (Array.isArray(codeRules) && codeRules.every(rule => /^function:[A-Za-z_]\w*$/.test(rule))));
      record.comparison = { numericAbsoluteTolerance, ignoreEmptyArtifact, ignoreFinalSpace, normalizeHorizontalSpace, compareListTokens, codeRules };
    }
  }
  return bundle;
}

module.exports = { loadPrivateGraders };
