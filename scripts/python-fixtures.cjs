const FILE_NAME = /^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/;
const CASE_BYTES = 96 * 1024;

function fixtureSize(files) {
  if (!Array.isArray(files) || files.length > 16) throw new TypeError('Invalid Python fixture list');
  const names = new Set();
  let bytes = 0;
  for (const file of files) {
    if (!file || typeof file.name !== 'string' || !FILE_NAME.test(file.name) || file.name === 'main.py'
      || typeof file.content !== 'string' || names.has(file.name)) throw new TypeError('Invalid Python fixture');
    names.add(file.name);
    bytes += Buffer.byteLength(file.name) + Buffer.byteLength(file.content);
  }
  if (bytes > CASE_BYTES) throw new TypeError('Python case fixture limit exceeded');
  return bytes;
}

function validateFixtures(fixtures, cases) {
  if (!Array.isArray(fixtures) || fixtures.length !== cases) throw new TypeError('Invalid Python fixture batch');
  let total = 0;
  for (const files of fixtures) total += fixtureSize(files);
  if (total > 1024 * 1024) throw new TypeError('Python batch fixture limit exceeded');
}

module.exports = { fixtureSize, validateFixtures };
