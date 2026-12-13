// This entry point is selected only by the isolated Render service.
const http = require('node:http');
const { createHash, timingSafeEqual } = require('node:crypto');
const assert = require('node:assert/strict');
const next = require('next');
const { assertPreviewDatabase } = require('./import-stepik.cjs');

async function main() {
  assertPreviewDatabase(process.env);
  assert.equal(process.env.ILMHONA_BROWSER_PREVIEW, '272786');
  const password = process.env.OOP_PREVIEW_PASSWORD;
  assert.ok(password?.length >= 32, 'Configure the preview password');
  const hash = s => createHash('sha256').update(s).digest();
  const expected = hash('Basic ' + Buffer.from('preview:' + password).toString('base64'));
  const app = next({ dev: false });
  await app.prepare();
  const handle = app.getRequestHandler();
  http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!timingSafeEqual(hash(req.headers.authorization || ''), expected)) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="Ilmhona preview"' });
      return res.end();
    }
    delete req.headers.authorization;
    return handle(req, res);
  }).listen(Number(process.env.PORT || 3000), '0.0.0.0');
}
main().catch(() => { console.error('Preview startup failed'); process.exitCode = 1; });
