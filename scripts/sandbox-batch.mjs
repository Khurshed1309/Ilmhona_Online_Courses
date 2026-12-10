import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';

export async function timed(timings, key, work) {
  const start = performance.now();
  try {
    return await work();
  } finally {
    timings[key] = (timings[key] ?? 0) + (performance.now() - start);
  }
}

export function sandboxBatch(evaluate, failureMessage, collectAtMiB) {
  async function work(request, send) {
    const timings = {};
    const phase = stage => send({ type: 'phase', stage });
    try {
      const { code, inputs, cached, grading, fixtures } = request ?? {};
      if (typeof code !== 'string' || Buffer.byteLength(code) > 256 * 1024 ||
          !Array.isArray(inputs) || !inputs.length || inputs.some(input => typeof input !== 'string')) {
        throw new TypeError('Invalid batch');
      }
      return await evaluate({ code, inputs, cached, grading, fixtures, phase, timings,
        artifact: (bytes, version) => send({ type: 'artifact', bytes, version }),
        report: result => send({ type: 'case', result }) });
    } catch (error) {
      console.error('Sandbox failed', error instanceof Error ? error.name : 'unknown');
      return { status: 'RUNTIME_ERROR', error: failureMessage, output: '', stderr: '', executionTimeMs: 0 };
    } finally {
      send({ type: 'measurements', timings });
    }
  }

  if (process.send) {
    let busy = false;
    process.send({ type: 'online' });
    process.on('disconnect', () => process.exit(0));
    process.on('message', async request => {
      if (busy) return;
      busy = true;
      let timings;
      const result = await work(request, message => {
        if (message.type === 'measurements') timings = message.timings;
        else process.send(message);
      });
      if (process.memoryUsage.rss() > collectAtMiB * 1024 ** 2) globalThis.gc?.();
      busy = false;
      process.send({ type: 'done', result, timings, rss: process.memoryUsage.rss() });
    });
  } else {
    // Keep the single-execution CLI used for sandbox diagnostics.
    const { code, input = '' } = JSON.parse(readFileSync(0, 'utf8'));
    let run;
    void work({ code, inputs: [input], grading: false }, message => {
      if (message.type === 'case') run = message.result;
    }).then(result => process.stdout.write(JSON.stringify(result ?? run)));
  }
}
