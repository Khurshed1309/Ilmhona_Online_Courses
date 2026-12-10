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

const listCheck = (actual, expected) => matchesPythonOutput(actual, expected, undefined, false, false, false, 0, false, true);
assert.ok(listCheck('[(1, 2), (3,)]', '[\n  (1,2),(3,),\n]'));
assert.ok(!listCheck('[(1, 2), (3)]', '[(1,2),(3,)]'));
assert.ok(!listCheck("['two words']", "['twowords']"));
assert.ok(!listCheck('[1 2]', '[12]'));

assert.ok(listCheck("{'a': {3, 2}, 'b': True}", "{'b': True, 'a': {2, 3}}"));
assert.ok(!listCheck("[{'a': 5}, {'a': 7}]", "[{'a': 7}, {'a': 5}]"));
assert.ok(!listCheck("{'a': [3, 2]}", "{'a': [2, 3]}"));
