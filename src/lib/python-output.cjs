const normalize = text => text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

function matchesPythonOutput(actual, expected, tolerance, unorderedLines = false, ignoreFinalSpace = false, ignoreEmptyArtifact = false, relativeTolerance = 0, normalizeHorizontalSpace = false) {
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
  if (unorderedLines) return JSON.stringify(left.split('\n').sort()) === JSON.stringify(right.split('\n').sort());
  if (!Number.isFinite(tolerance) || tolerance <= 0) return false;

  const fields = value => value.split(/([ \n\t]+)/);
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
