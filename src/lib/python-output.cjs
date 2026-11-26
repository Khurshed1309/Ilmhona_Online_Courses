const normalize = text => text.replace(/\r\n?/g, '\n').replace(/\n$/, '');
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

function matchesPythonOutput(actual, expected, tolerance) {
  const left = normalize(actual);
  const right = normalize(expected);
  if (left === right) return true;
  if (!Number.isFinite(tolerance) || tolerance <= 0 || !decimal.test(left) || !decimal.test(right)) return false;
  const [x, y] = [Number(left), Number(right)];
  return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= tolerance;
}
module.exports = { matchesPythonOutput };
