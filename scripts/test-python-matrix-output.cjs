const assert = require('node:assert/strict');
const { matchesPythonOutput } = require('../src/lib/python-output.cjs');

const expected = '1 2\n3 4';
const matrixCheck = (actual, expected) => matchesPythonOutput(actual, expected, undefined, false, false, false, 0, true);
assert.ok(matrixCheck(' 1\t  2\r\n3   4  \n', expected));
assert.ok(!matrixCheck('1 2 3 4', expected));
assert.ok(!matrixCheck('1 2\n4 3', expected));
assert.ok(!matrixCheck('1 2\n\n3 4', expected));
assert.ok(!matrixCheck('12\n3 4', expected));
assert.ok(!matchesPythonOutput('1  2\n3 4', expected));
assert.ok(matchesPythonOutput('(-0.0, 1.0)', '(0.0, 1.0)', 1e-9));
assert.ok(matchesPythonOutput('(1.5000000000001,5.5)', '(1.5, 5.5)', 1e-9));
assert.ok(!matchesPythonOutput('(5.5, 1.5)', '(1.5, 5.5)', 1e-9));
assert.ok(!matchesPythonOutput('[1.5, 5.5]', '(1.5, 5.5)', 1e-9));
