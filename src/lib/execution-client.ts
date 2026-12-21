import { request as httpRequest } from 'node:http';
import { createInterface } from 'node:readline';
import type { ExecutionBatch, ExecutionRequest } from './execution-worker.ts';
import { executionLabels } from './execution-events.ts';

export async function runIsolatedBatch(language: 'python' | 'cpp', request: ExecutionRequest): Promise<ExecutionBatch> {
  const socketPath = process.env.ILMHONA_RUNNER_SOCKET;
  if (process.env.ILMHONA_DEPLOYMENT !== 'corporate' && !socketPath) {
    const worker = await import('./execution-worker.ts');
    return worker.runIsolatedBatch(language, request);
  }
  const unavailable: ExecutionBatch = {
    cases: [], timings: {},
    failure: { status: 'RUNTIME_ERROR', error: 'Изолированная среда выполнения недоступна.',
      output: '', stderr: '', executionTimeMs: 0 },
  };
  if (!socketPath || request.signal?.aborted) return unavailable;

  const { signal, progress, code, inputs, fixtures, grading, startupMs, deadlineMs, gradingMs, perTestMs } = request;
  const body = JSON.stringify({ language, code, inputs, fixtures, grading, startupMs, deadlineMs, gradingMs, perTestMs });
  try {
    return await new Promise<ExecutionBatch>((resolve, reject) => {
      const outgoing = httpRequest({
        socketPath, path: '/batch', method: 'POST',
        signal: AbortSignal.any([AbortSignal.timeout(deadlineMs + 5000), ...(signal ? [signal] : [])]),
        headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
      }, async response => {
        try {
          if (response.statusCode !== 200) throw new Error('Runner rejected request');
          let bytes = 0;
          response.on('data', chunk => {
            bytes += chunk.length;
            if (bytes > 32 * 1024 ** 2) response.destroy(new Error('Runner response too large'));
          });
          for await (const line of createInterface({ input: response, crlfDelay: Infinity })) {
            const message = JSON.parse(line);
            if (message.type === 'progress' && Object.hasOwn(executionLabels, message.event?.stage ?? '')) {
              progress?.(message.event);
            }
            if (message.type === 'result' && Array.isArray(message.batch?.cases)) {
              resolve(message.batch);
              return;
            }
          }
          reject(new Error('Missing runner result'));
        } catch (error) {
          response.destroy();
          reject(error);
        }
      });
      outgoing.on('error', reject);
      outgoing.end(body);
    });
  } catch {
    return unavailable;
  }
}
