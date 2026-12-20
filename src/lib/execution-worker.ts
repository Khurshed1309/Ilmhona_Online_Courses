import { createHash } from 'node:crypto';
import { spawn, type ChildProcess } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { PythonFixture, RunResult } from './cpp-runner';
import type { ExecutionProgress, ExecutionStage } from './execution-events';

type Language = 'python' | 'cpp';
type Worker = {
  child: ChildProcess;
  batches: number;
  loadedCppKey?: string;
  exited: Promise<void>;
  idle?: ReturnType<typeof setTimeout>;
  retiring?: boolean;
};
export type ExecutionBatch = { cases: RunResult[]; failure?: RunResult; timings: Record<string, number> };
export type ExecutionRequest = {
  code: string; inputs: string[]; fixtures?: PythonFixture[][]; owner?: string; grading?: boolean;
  deadlineMs: number; startupMs: number; gradingMs?: number; perTestMs: number; progress?: ExecutionProgress; signal?: AbortSignal;
};
const singleUse = process.env.ILMHONA_RUNNER_SINGLE_USE === '1';
const limits = {
  python: { idle: 120_000, batches: 128, idleRss: 150, activeRss: 190 },
  cpp: { idle: 120_000, batches: 64, idleRss: 255, activeRss: 330 },
};
type Artifact = { bytes: Uint8Array; expires: number; timer: ReturnType<typeof setTimeout> };
const cacheLimits = { entries: 12, bytes: 6 * 1024 ** 2, item: 2 * 1024 ** 2, ttl: 90_000 };
class ArtifactCache {
  private items = new Map<string, Artifact>();
  private size = 0;
  private version = '';

  key(owner: string | undefined, code: string) {
    return createHash('sha256').update(JSON.stringify([owner, this.version, code])).digest('hex');
  }

  private drop(key: string, item: Artifact) {
    clearTimeout(item.timer);
    this.items.delete(key);
    this.size -= item.bytes.byteLength;
  }

  get(key: string) {
    const now = Date.now();
    for (const [key, item] of this.items) if (item.expires <= now) this.drop(key, item);
    const item = this.items.get(key);
    if (item) {
      this.items.delete(key);
      this.items.set(key, item);
    }
    return item;
  }

  set(owner: string | undefined, code: string, version: string, bytes: Uint8Array) {
    if (bytes.byteLength > cacheLimits.item || !bytes.byteLength) return undefined;
    if (version !== this.version) {
      for (const [key, entry] of this.items) this.drop(key, entry);
      this.version = version;
    }
    const key = this.key(owner, code);
    const old = this.items.get(key);
    if (old) this.drop(key, old);
    for (const [key, entry] of this.items) {
      if (this.items.size < cacheLimits.entries && this.size + bytes.byteLength <= cacheLimits.bytes) break;
      this.drop(key, entry);
    }
    const expires = Date.now() + cacheLimits.ttl;
    const timer = setTimeout(() => {
      const item = this.items.get(key);
      if (item?.timer === timer) this.drop(key, item);
    }, cacheLimits.ttl);
    timer.unref();
    this.items.set(key, { bytes, expires, timer });
    this.size += bytes.byteLength;
    return key;
  }
}

const globalWorkers = globalThis as typeof globalThis & {
  ilmhonaExecutionWorkers?: Partial<Record<Language, Worker>>;
  ilmhonaActiveWorkers?: Set<Language>;
  ilmhonaCppArtifacts?: ArtifactCache;
};
const workers = globalWorkers.ilmhonaExecutionWorkers ??= {};
const artifacts = globalWorkers.ilmhonaCppArtifacts ??= new ArtifactCache();
const active = globalWorkers.ilmhonaActiveWorkers ??= new Set<Language>();

function newWorker(language: Language): Worker {
  const child = spawn(process.execPath, [
    '--max-old-space-size=96', '--wasm-max-mem-pages=2048', '--liftoff-only', '--expose-gc',
    path.join(process.cwd(), 'scripts', language + '-sandbox.mjs'),
    ...(language === 'cpp' && process.env.ILMHONA_CPP_OPTIMIZATION === '-O1' ? ['-O1'] : []),
  ], {
    env: { NODE_ENV: 'production' },
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    serialization: 'advanced',
    windowsHide: true,
  });
  child.on('error', error => console.error('Execution worker failed', { language, code: (error as NodeJS.ErrnoException).code }));
  const exited = new Promise<void>(resolve => child.once('close', () => resolve()));
  return { child, batches: 0, exited };
}

async function retire(language: Language, worker: Worker) {
  clearTimeout(worker.idle);
  worker.retiring = true;
  worker.child.ref();
  worker.child.kill('SIGKILL');
  await worker.exited;
  if (workers[language] === worker) delete workers[language];
}

function failure(status: RunResult['status'], error: string): RunResult {
  return { status, error, output: '', stderr: '', executionTimeMs: 0 };
}

export async function runIsolatedBatch(language: Language, request: ExecutionRequest): Promise<ExecutionBatch> {
  if (request.signal?.aborted) return { cases: [], timings: {}, failure: failure('RUNTIME_ERROR', 'Запуск отменён.') };
  if (active.size > 0) {
    return { cases: [], timings: {}, failure: failure('RUNTIME_ERROR', 'Среда занята. Повторите через несколько секунд.') };
  }
  active.add(language);
  let worker: Worker | undefined;
  let rss = Infinity;
  try {
    // Keep one prepared runtime. Switching languages releases the previous
    // process before reserving memory for another WASM engine.
    const other = language === 'python' ? 'cpp' : 'python';
    if (workers[other]) await retire(other, workers[other]);
    const started = performance.now();
    const previous = workers[language];
    if (previous && (previous.retiring || !previous.child.connected)) await retire(language, previous);
    const current = worker = workers[language] ??= newWorker(language);
    current.batches++;
    clearTimeout(current.idle);
    const { child } = current;
    child.ref();
    child.channel?.ref();
    const timings: Record<string, number> = {};
    const cases: RunResult[] = [];
    request.progress?.({ stage: 'preparing' });

    return await new Promise<ExecutionBatch>(resolve => {
      let phase: ExecutionStage = 'preparing';
      let first = true;
      let finished = false;
      let perCase: ReturnType<typeof setTimeout> | undefined;
      let runningAt: number | undefined;
      let checkingMemory = false;
      const memory = process.platform === 'linux' && child.pid ? setInterval(async () => {
        if (checkingMemory || finished) return;
        checkingMemory = true;
        try {
          const status = await readFile('/proc/' + child.pid + '/status', 'utf8');
          const kib = Number(/^VmRSS:\s+(\d+)/m.exec(status)?.[1]);
          if (kib > limits[language].activeRss * 1024) {
            finish(failure('RUNTIME_ERROR', 'Превышен лимит памяти среды выполнения.'));
          }
        } catch {
          // Process exit may race the probe; the IPC disconnect handles it.
        } finally {
          checkingMemory = false;
        }
      }, 200) : undefined;
      const deadline = setTimeout(expire, request.deadlineMs);
      const startup = setTimeout(expire, request.startupMs);
      let gradingDeadline: ReturnType<typeof setTimeout> | undefined;

      function expire() {
        const activity = phase === 'compiling' || phase === 'linking' ? 'компиляции' : phase === 'preparing' ? 'подготовки' : 'выполнения';
        finish({ ...failure('TIME_LIMIT_EXCEEDED', 'Превышено время ' + activity + (language === 'cpp' ? ' C++.' : ' Python.')),
          executionTimeMs: runningAt === undefined ? 0 : Math.round(performance.now() - runningAt) });
      }

      function finish(error?: RunResult) {
        if (finished) return;
        finished = true;
        clearInterval(memory);
        clearTimeout(deadline);
        clearTimeout(startup);
        clearTimeout(gradingDeadline);
        clearTimeout(perCase);
        request.signal?.removeEventListener('abort', abortExecution);
        child.off('message', receive);
        child.off('disconnect', disconnected);
        timings.workerTotal = Math.round(performance.now() - started);
        resolve({ cases, timings, failure: error });
      }

      function abortExecution() {
        current.retiring = true;
        finish(failure('RUNTIME_ERROR', 'Запуск отменён.'));
      }

      function disconnected() {
        finish(failure('RUNTIME_ERROR', 'Среда выполнения завершилась с ошибкой.'));
      }

      function receive(msg: { type?: string; stage?: ExecutionStage; result?: RunResult; rss?: number;
        timings?: Record<string, number>; bytes?: Uint8Array; version?: string }) {
        if (!msg || typeof msg !== 'object') return disconnected();
        if (first) {
          first = false;
          timings.firstEvent = Math.round(performance.now() - started);
        }
        if (msg.type === 'online') {
          timings.workerBoot = Math.round(performance.now() - started);
        } else if (msg.type === 'artifact' && language === 'cpp' && msg.bytes instanceof Uint8Array && typeof msg.version === 'string') {
          if (!singleUse) current.loadedCppKey = artifacts.set(request.owner, request.code, msg.version, msg.bytes);
        } else if (msg.type === 'phase' && msg.stage) {
          phase = msg.stage;
          clearTimeout(perCase);
          if (phase === 'running') {
            runningAt = performance.now();
            clearTimeout(startup);
            if (request.gradingMs && !gradingDeadline) gradingDeadline = setTimeout(expire, request.gradingMs);
            perCase = setTimeout(expire, request.perTestMs);
          }
          request.progress?.({
            stage: request.grading && phase === 'running' ? 'grading' : phase,
            ...(request.grading && phase === 'running' ? { completed: cases.length, total: request.inputs.length } : {}),
          });
        } else if (msg.type === 'case' && msg.result && cases.length < request.inputs.length) {
          clearTimeout(perCase);
          cases.push(msg.result);
        } else if (msg.type === 'done') {
          if (msg.result?.status === "RUNTIME_ERROR") current.retiring = true;
          rss = msg.rss ?? Infinity;
          Object.assign(timings, msg.timings);
          if (Number.isFinite(rss)) timings.workerRssMiB = Math.round(rss / 1024 ** 2);
          if (!msg.result && cases.length !== request.inputs.length) return disconnected();
          finish(msg.result);
        } else {
          disconnected();
        }
      }

      request.signal?.addEventListener('abort', abortExecution, { once: true });
      if (request.signal?.aborted) { abortExecution(); return; }
      child.on('message', receive);
      child.once('disconnect', disconnected);
      const { code, inputs, owner, grading } = request;
      const artifactKey = language === 'cpp' ? artifacts.key(owner, code) : undefined;
      const artifact = artifactKey ? artifacts.get(artifactKey) : undefined;
      const cached = artifact && artifactKey ? {
        key: artifactKey,
        bytes: artifactKey === current.loadedCppKey ? undefined : artifact.bytes,
      } : undefined;

      if (cached) current.loadedCppKey = cached.key;
      child.send({ code, inputs, grading, cached, fixtures: request.fixtures }, err => { if (err) disconnected(); });
    });
  } catch {
    return { cases: [], timings: {}, failure: failure('RUNTIME_ERROR', 'Не удалось запустить среду выполнения.') };
  } finally {
    if (worker) {
      const budget = limits[language];
      if (singleUse || worker.retiring || !worker.child.connected || rss > budget.idleRss * 1024 ** 2 || worker.batches >= budget.batches) {
        await retire(language, worker);
      } else {
        const idle = worker;
        idle.child.unref();
        idle.child.channel?.unref();
        idle.idle = setTimeout(() => void retire(language, idle), budget.idle);
        idle.idle.unref();
      }
    }
    active.delete(language);
  }
}
