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
