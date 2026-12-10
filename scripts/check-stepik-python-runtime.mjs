import assert from 'node:assert/strict';
import { runPythonCode } from '../src/lib/python-runner.ts';

const core = await runPythonCode(`
import random
from decimal import Decimal
from fractions import Fraction

def transpose(rows):
    return list(zip(*rows))

assert transpose([[1, 2], [3, 4]]) == [(1, 3), (2, 4)]
assert set((1, 2, 1)) == {1, 2}
assert {'a': 3}['a'] == 3
assert random.Random(42).randrange(10) in range(10)
assert Decimal('0.1') + Decimal('0.2') == Decimal('0.3')
assert Fraction(2, 3) * Fraction(3, 4) == Fraction(1, 2)
assert (1+2j).conjugate() == 1-2j
print('ok')
`, '');
assert.equal(core.status, 'SUCCESS', core.stderr);
assert.equal(core.output.trim(), 'ok');

const environment = await runPythonCode(`
try:
    import tkinter
except ImportError:
    print('tkinter unavailable')
else:
    print('tkinter import available')

try:
    with open('ilmhona-runtime-check.txt', 'w', encoding='utf-8') as file:
        file.write('ok')
    with open('ilmhona-runtime-check.txt', encoding='utf-8') as file:
        print('local write:', file.read())
except OSError:
    print('local write unavailable')
`, '');
assert.equal(environment.status, 'SUCCESS', environment.stderr);
console.log('Core Python types, random, decimal and fractions passed.');
console.log(environment.output.trim());
