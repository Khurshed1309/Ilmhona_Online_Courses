import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { fetchWASIFS } from '@runno/sandbox';
import { MAX_IO, startWasi } from './wasi-stdio.mjs';

const MAX_WASM = 2 * 1024 * 1024;
const runtime = import.meta.resolve('@runno/sandbox');
const asset = (name) => new URL('./langs/' + name, runtime);

async function compile(artifact, code) {
  const fs = await fetchWASIFS(asset('clang-fs.tar.gz').href);
  const now = new Date();
  fs['/main.cpp'] = {
    path: 'main.cpp', content: code, mode: 'string',
    timestamps: { access: now, modification: now, change: now },
  };
  const compiler = await startWasi(await readFile(asset('clang.wasm')), [
    'clang', '-cc1', '-triple', 'wasm32-unknown-wasi', '-std=c++17', '-emit-obj', '-disable-free',
    '-isysroot', '/sys', '-internal-isystem', '/sys/include/c++/v1', '-internal-isystem', '/sys/include',
    '-internal-isystem', '/sys/lib/clang/8.0.1/include', '-ferror-limit', '4', '-O1',
    '-o', '/program.o', '-x', 'c++', '/main.cpp',
  ], fs);
  if (compiler.overflow || compiler.result?.exitCode !== 0) {
    return {
      status: 'COMPILATION_ERROR',
      compilerOutput: compiler.stderr || compiler.stdout || 'Не удалось скомпилировать программу C++.',
    };
  }
  const linker = await startWasi(await readFile(asset('wasm-ld.wasm')), [
    'wasm-ld', '--no-threads', '--max-memory=134217728', '-z', 'stack-size=1048576',
    '-L/sys/lib/wasm32-wasi', '/sys/lib/wasm32-wasi/crt1.o', '/program.o',
    '-lc', '-lc++', '-lc++abi', '/sys/lib/clang/8.0.1/lib/wasi/libclang_rt.builtins-wasm32.a',
    '-o', '/program.wasm',
  ], compiler.result.fs);
  if (linker.overflow || linker.result?.exitCode !== 0) {
    return {
      status: 'COMPILATION_ERROR',
      compilerOutput: linker.stderr || linker.stdout || 'Не удалось собрать программу C++.',
    };
  }
  const program = linker.result.fs['/program.wasm'];
  if (!program || program.mode !== 'binary' || program.content.byteLength > MAX_WASM) {
    return { status: 'COMPILATION_ERROR', compilerOutput: 'Скомпилированная программа отсутствует или слишком велика.' };
  }

  // This fixed, private file contains bytecode only. The guest does not receive
  // the directory, compiler files, process environment, or host file handles.
  await writeFile(artifact, program.content, { mode: 0o600, flag: 'wx' });
  return { status: 'SUCCESS' };
}

async function run(artifact, input) {
  const program = await readFile(artifact);
  if (program.length > MAX_WASM) throw new Error('invalid bytecode artifact');
  const { result, stdout, stderr, overflow } = await startWasi(program, ['program'], {}, input);
  if (overflow) return { status: 'RUNTIME_ERROR', output: stdout, stderr, error: 'Превышен объём вывода программы' };
  if (result.exitCode !== 0) {
    return { status: 'RUNTIME_ERROR', output: stdout, stderr, error: `Программа завершилась с ошибкой (код ${result.exitCode}).` };
  }
  return { status: 'SUCCESS', output: stdout, stderr };
}

const started = performance.now();
let reply;
try {
  const [mode, artifact] = process.argv.slice(2);
  const json = readFileSync(0, 'utf8');
  const { code, input } = JSON.parse(json);
  if (mode === 'compile' && typeof code === 'string' && Buffer.byteLength(code) <= MAX_IO) {
    reply = await compile(artifact, code);
  } else if (mode === 'run' && typeof input === 'string' && Buffer.byteLength(input) <= 16 * 1024) {
    reply = await run(artifact, input);
  } else {
    reply = { status: 'RUNTIME_ERROR', error: 'Неверные данные запуска C++.' };
  }
} catch (error) {
  // Avoid passing host paths or runtime internals to students.
  console.error('[cpp-sandbox]', error instanceof Error ? error.name : 'unknown');
  reply = { status: 'RUNTIME_ERROR', error: 'Не удалось выполнить программу в среде C++.' };
}
process.stdout.write(JSON.stringify({ ...reply, executionTimeMs: Math.round(performance.now() - started) }));
