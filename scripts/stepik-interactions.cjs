const assert = require('node:assert/strict');

const labels = rows => Array.isArray(rows) && rows.length > 0 && rows.every(value => typeof value === 'string');
const indices = (value, size) => Array.isArray(value) &&
  value.every(index => Number.isInteger(index) && index >= 0 && index < size);

module.exports = function authorInteraction(kind, multiple, record) {
  const task = record.interaction;
  const accepted = record.accepted ?? [];
  assert.equal(task.kind, kind);
  assert.ok(Array.isArray(accepted), 'Ключ должен быть массивом');
  let interaction;
  let valid;
  switch (kind) {
    case 'choice':
      assert.ok(labels(task.options) && task.multiple === multiple);
      interaction = { kind, options: task.options, multiple };
      valid = value => indices(value, task.options.length) && (multiple ? value.length > 0 : value.length === 1);
      break;
    case 'matching':
      assert.ok(labels(task.prompts) && labels(task.options));
      interaction = { kind, prompts: task.prompts, options: task.options };
      valid = value => indices(value, task.options.length) && value.length === task.prompts.length;
      break;
    case 'fill-blanks':
      assert.ok(labels(task.segments) && Array.isArray(task.options) && task.options.length &&
        task.segments.length === task.options.length + 1 && task.options.every(group => Array.isArray(group) && group.every(value => typeof value === 'string')));
      interaction = { kind, segments: task.segments, options: task.options };
      valid = value => labels(value) && value.length === task.options.length &&
        value.every((answer, index) => !task.options[index].length || task.options[index].includes(answer));
      break;
    case 'sorting':
      assert.ok(labels(task.options));
      interaction = { kind, options: task.options };
      valid = value => indices(value, task.options.length) && new Set(value).size === task.options.length && value.length === task.options.length;
      break;
    case 'table':
      assert.ok(labels(task.rows) && labels(task.columns) && typeof task.multiple === 'boolean');
      interaction = { kind, rows: task.rows, columns: task.columns, multiple: task.multiple };
      valid = value => Array.isArray(value) && value.length === task.rows.length && value.every(row =>
        indices(row, task.columns.length) && (task.multiple || row.length === 1));
      break;
    case 'string':
    case 'number':
      interaction = { kind };
      valid = value => typeof value === 'string' && (kind === 'string' || (value.trim() && Number.isFinite(Number(value))));
      break;
    default: throw new Error('Недопустимый тип авторского ключа ' + kind);
  }
  assert.ok(accepted.every(valid), 'Некорректный оригинальный ключ');
  if (kind === 'number') assert.ok(record.tolerance === undefined || (Number.isFinite(record.tolerance) && record.tolerance >= 0));
  assert.ok(record.comparison === undefined ||
    (kind === 'number' && record.comparison === 'literal') ||
    (kind === 'string' && record.comparison === 'hexadecimal'));
  return { interaction, accepted, comparison: record.comparison, tolerance: kind === 'number' ? record.tolerance : undefined };
};
