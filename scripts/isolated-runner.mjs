import { createServer } from 'node:http';
import { chmod, lstat, unlink } from 'node:fs/promises';
import { runIsolatedBatch } from '../src/lib/execution-worker.ts';

const socketPath = process.env.ILMHONA_RUNNER_SOCKET;
if (!socketPath || process.env.ILMHONA_RUNNER_SINGLE_USE !== '1') {
  throw new Error('Configure the runner socket and enable single-use workers');
}
const existing = await lstat(socketPath).catch(error => {
  if (error.code !== 'ENOENT') throw error;
});
if (existing) {
  if (!existing.isSocket()) throw new Error('Unexpected file at runner socket path');
  await unlink(socketPath);
}

const bodyLimit = 48 * 1024 ** 2;
const boundedTime = (time, max) => Number.isSafeInteger(time) && time > 0 && time <= max;
let busy = false;

const server = createServer({ requestTimeout: 15_000, headersTimeout: 5000 }, async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/batch') {
    res.writeHead(404).end();
    return;
  }
  if (busy) {
    res.writeHead(429, { Connection: 'close' }).end();
    return;
  }
  const length = Number(req.headers['content-length']);
  if (!Number.isSafeInteger(length) || length < 1 || length > bodyLimit) {
    res.writeHead(413, { Connection: 'close' }).end();
    return;
  }
  busy = true;
  const controller = new AbortController();
  const bodyTimeout = setTimeout(() => req.destroy(), 5000);
  res.on('close', () => controller.abort());
  try {
    const chunks = [];
    let bytes = 0;
    for await (const chunk of req) {
      bytes += chunk.length;
      if (bytes > bodyLimit) return req.destroy();
      chunks.push(chunk);
    }
    clearTimeout(bodyTimeout);
    const { language, deadlineMs, startupMs, gradingMs, perTestMs, code, inputs, fixtures, grading } =
      JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!['python', 'cpp'].includes(language) || typeof code !== 'string' ||
        Buffer.byteLength(code) > 512 * 1024 ||
        !Array.isArray(inputs) || !inputs.length || inputs.length > 128 ||
        inputs.some(input => typeof input !== 'string' || Buffer.byteLength(input) > 256 * 1024) ||
        !boundedTime(deadlineMs, 120_000) || !boundedTime(startupMs, 60_000) ||
        !boundedTime(perTestMs, 10_000) || (gradingMs !== undefined && !boundedTime(gradingMs, 90_000))) {
      res.writeHead(400).end();
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
    const batch = await runIsolatedBatch(language, {
      code, inputs, fixtures, grading: grading === true, deadlineMs, startupMs, gradingMs, perTestMs,
      signal: controller.signal,
      progress(event) {
        if (!res.destroyed) res.write(JSON.stringify({ type: 'progress', event }) + '\n');
      },
    });
    if (!res.destroyed) res.end(JSON.stringify({ type: 'result', batch }) + '\n');
  } catch {
    if (!res.headersSent) res.writeHead(400);
    res.end();
  } finally {
    clearTimeout(bodyTimeout);
    busy = false;
  }
});
server.maxConnections = 4;
process.umask(0o177);
server.listen(socketPath, () => {
  void chmod(socketPath, 0o600).catch(() => process.exit(1));
});
