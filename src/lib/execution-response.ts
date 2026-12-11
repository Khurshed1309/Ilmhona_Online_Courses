import { NextResponse } from 'next/server';
import type { RunResult } from './cpp-runner';
import { executionStreamType, type ExecutionEvent, type ExecutionProgress } from './execution-events';

export function executionResponse(req: Request, run: (progress: ExecutionProgress, signal: AbortSignal) => Promise<Response>) {
  if (!req.headers.get('accept')?.includes(executionStreamType)) return run(() => undefined, req.signal);

  const encoder = new TextEncoder();
  const cancelled = new AbortController();
  const signal = AbortSignal.any([req.signal, cancelled.signal]);
  let closed = false;
  const stream = new ReadableStream({
    start(controller) {
      const send = (message: unknown) => {
        if (!closed) controller.enqueue(encoder.encode(JSON.stringify(message) + '\n'));
      };
      void (async () => {
        try {
          const response = await run((event: ExecutionEvent) => send({ type: 'progress', ...event }), signal);
          send({ type: 'result', status: response.status, data: await response.json() });
        } catch {
          send({ type: 'result', status: 500, data: { error: 'Сервис выполнения временно недоступен.' } });
        } finally {
          if (!closed) controller.close();
        }
      })();
    },
    cancel() { closed = true; cancelled.abort(); },
  });
  return new Response(stream, {
    headers: { 'Content-Type': executionStreamType + '; charset=utf-8', 'Cache-Control': 'no-store, no-transform' },
  });
}

type ExecutionResult = Omit<RunResult, 'status'> & { status: RunResult['status'] | 'SAMPLES_PASSED' | 'NEEDS_REVISION' };

export function executionJson<T extends ExecutionResult>(result: T, requestTimings: Record<string, number>) {
  const combined = { ...result.timings, ...requestTimings };
  delete combined.workerRssMiB;
  const timings = Object.fromEntries(Object.entries(combined).map(([key, value]) => [key, Math.round(value)]));
  const header = Object.entries(timings).filter(([key]) => key !== 'artifactHit')
    .map(([key, value]) => key + ';dur=' + value).join(', ');
  return NextResponse.json({ ...result, timings }, { headers: { 'Server-Timing': header } });
}
