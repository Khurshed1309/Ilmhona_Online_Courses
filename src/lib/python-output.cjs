const { canonicalPythonContainer } = require('./python-literal-output.cjs');
const normalize = text => text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

function matchesPythonOutput(actual, expected, tolerance, unorderedLines = false, ignoreFinalSpace = false, ignoreEmptyArtifact = false, relativeTolerance = 0, normalizeHorizontalSpace = false, compareListTokens = false) {
  let left = normalize(actual);
  let right = normalize(expected);
  if (normalizeHorizontalSpace) {
    // Matrix rows are significant. Accept equivalent horizontal separators only.
    const normalizeRow = row => row.replace(/^[ \t]+|[ \t]+$/g, '').replace(/[ \t]+/g, ' ');
    left = left.split('\n').map(normalizeRow).join('\n');
    right = right.split('\n').map(normalizeRow).join('\n');
  } else if (ignoreFinalSpace) {
    left = left.replace(/[ \t]+$/gm, '');
    right = right.replace(/[ \t]+$/gm, '');
  }
  if (ignoreEmptyArtifact && left === '' && /^[\s\u00a0]*$/.test(right)) return true;
  if (left === right) return true;
  if (compareListTokens) {
    const actualValue = canonicalPythonContainer(left);
    return actualValue !== null && actualValue === canonicalPythonContainer(right);
  }
  if (unorderedLines) return JSON.stringify(left.split('\n').sort()) === JSON.stringify(right.split('\n').sort());
  if (!Number.isFinite(tolerance) || tolerance <= 0) return false;

  // Coordinates are presented as a Python tuple. Keep the delimiters and
  // compare the numeric fields with the same tolerance as other numbers.
  const tuple = /^\(\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?\s*,\s*[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?\s*\)$/i;
  const tupleFields = tuple.test(left) && tuple.test(right);
  const fields = value => tupleFields
    ? value.slice(1,-1).split(',').map(field => field.trim())
    : value.split(/([ \n\t]+)/);
  const observed = fields(left);
  const wanted = fields(right);
  return observed.length === wanted.length && observed.every((value, index) => {
    const reference = wanted[index];
    if (value === reference) return true;
    if (!decimal.test(value) || !decimal.test(reference)) return false;
    const [x, y] = [Number(value), Number(reference)];
    return Number.isFinite(x) && Number.isFinite(y) &&
      Math.abs(x - y) <= Math.max(tolerance, Math.max(relativeTolerance, Number.EPSILON * 4) * Math.abs(y));
  });
}
module.exports = { matchesPythonOutput };
