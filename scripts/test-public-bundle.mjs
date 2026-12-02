import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = '.next/static';
const files = readdirSync(root, { recursive: true }).filter(path => path.endsWith('.js'));
assert(files.length > 0, 'Build the client bundles first');
for (const file of files) {
  const source = readFileSync(join(root, file), 'utf8');
  assert(!/teacher123|student123|(?:teacher|dmitry)@cpp-edu\.ru/.test(source), file);
}
console.log('Scanned all public JavaScript bundles for the historical demo credentials.');
