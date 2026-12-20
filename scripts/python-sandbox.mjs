import { readFile } from 'node:fs/promises';
import { loadWasiFilesystem } from './wasi-filesystem.mjs';
import { validateFixtures } from './python-fixtures.cjs';
import { startWasi } from './wasi-stdio.mjs';
import { sandboxBatch, timed } from './sandbox-batch.mjs';

const runtime = import.meta.resolve('@runno/sandbox');
const binary = new URL('./langs/python-3.11.3.wasm', runtime);
const library = new URL('./langs/python-3.11.3.tar.gz', runtime);
let prepared;

async function evaluate({ code, inputs, grading, fixtures, phase, report, timings }) {
  if (inputs.length > 128 || inputs.some(input => Buffer.byteLength(input) > 256 * 1024)) throw new TypeError('Invalid Python inputs');
  if (fixtures !== undefined) validateFixtures(fixtures, inputs.length);
  prepared ??= Promise.all([
    timed(timings, 'wasmRead', () => readFile(binary)).then(bytes => timed(timings, 'wasmCompile', () => WebAssembly.compile(bytes))),
    timed(timings, 'filesystemLoad', () => loadWasiFilesystem(library)),
  ]).catch(error => { prepared = undefined; throw error; });
  const [module, template] = await prepared;
  for (const [index, input] of inputs.entries()) {
    // Binary buffers in the WASI drive are writable in place. A deep clone
    // is required even when the input program only appears to read files.
    const fs = await timed(timings, 'filesystemClone', () => structuredClone(template));
    const now = new Date();
    for (const { name, content } of fixtures?.[index] ?? []) {
      const key = '/' + name;
      if (Object.hasOwn(fs, key)) throw new TypeError('Fixture conflicts with the WASI image');
      fs[key] = { path: name, content, mode: 'string', timestamps: { access: now, modification: now, change: now } };
    }
    fs['/main.py'] = {
      path: 'main.py', content: code, mode: 'string',
      timestamps: { access: now, modification: now, change: now },
    };
    let start = 0;
    const run = await startWasi(module, ['python', '-u', '/main.py'], fs, input, () => {
      start = performance.now();
      phase('running');
    });
    const elapsed = performance.now() - start;
    timings.guest = (timings.guest ?? 0) + elapsed;
    const result = { output: run.stdout, stderr: run.stderr, executionTimeMs: Math.round(elapsed) };
    if (run.overflow) {
      report({ ...result, status: 'RUNTIME_ERROR', error: 'Программа превысила лимит вывода (64 КБ).' });
    } else if (run.result?.exitCode === 0) {
      report({ ...result, status: 'SUCCESS' });
    } else if (!run.stderr.includes('Traceback (most recent call last):') &&
               /^(?:SyntaxError|IndentationError|TabError):/m.test(run.stderr)) {
      const failure = { ...result, status: 'COMPILATION_ERROR', compilerOutput: run.stderr };
      // Runtime diagnostics may contain input-dependent values. Only the first
      // public Run response carries diagnostics; all grading responses use a case.
      if (grading) return { ...failure, output: '', stderr: '', compilerOutput: 'Ошибка синтаксиса Python.' };
      return failure;
    } else {
      report({ ...result, status: 'RUNTIME_ERROR', error: 'Программа завершилась с ошибкой.' });
    }
  }
}
sandboxBatch(evaluate, 'Не удалось выполнить программу Python.', 138);
