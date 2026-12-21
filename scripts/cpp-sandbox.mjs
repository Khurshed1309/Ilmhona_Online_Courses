import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { loadWasiFilesystem } from './wasi-filesystem.mjs';
import { startWasi } from './wasi-stdio.mjs';
import { sandboxBatch, timed } from './sandbox-batch.mjs';

const MAX_WASM = 2 * 1024 * 1024;
const runtime = import.meta.resolve('@runno/sandbox');
const asset = (name) => new URL('./langs/' + name, runtime);
const optimization = process.argv[2] === '-O1' ? '-O1' : '-O0';
const compileFlags = [
  'clang', '-cc1', '-triple', 'wasm32-unknown-wasi', '-std=c++17', '-emit-obj', '-disable-free',
  '-isysroot', '/sys', '-internal-isystem', '/sys/include/c++/v1', '-internal-isystem', '/sys/include',
  '-internal-isystem', '/sys/lib/clang/8.0.1/include', '-ferror-limit', '4', optimization,
  '-o', '/program.o', '-x', 'c++', '/main.cpp',
];
const linkFlags = [
  'wasm-ld', '--no-threads', '--max-memory=134217728', '-z', 'stack-size=1048576',
  '-L/sys/lib/wasm32-wasi', '/sys/lib/wasm32-wasi/crt1.o', '/program.o',
  '-lc', '-lc++', '-lc++abi', '/sys/lib/clang/8.0.1/lib/wasi/libclang_rt.builtins-wasm32.a',
  '-o', '/program.wasm',
];
let lastModule;
let prepared;

async function prepare(timings) {
  const load = async file => {
    const name = file === 'clang.wasm' ? 'clang' : 'linker';
    const bytes = await timed(timings, name + 'Read', () => readFile(asset(file)));
    const module = await timed(timings, name + 'WasmCompile', () => WebAssembly.compile(bytes));
    return { module, digest: createHash('sha256').update(bytes).digest('hex') };
  };
  const [fs, compiler, linker] = await Promise.all([
    timed(timings, 'filesystemLoad', () => loadWasiFilesystem(asset('clang-fs.tar.gz'))),
    load('clang.wasm'), load('wasm-ld.wasm'),
  ]);
  const version = JSON.stringify([compiler.digest, linker.digest, compileFlags, linkFlags]);
  return { fs, compiler: compiler.module, linker: linker.module, version };
}

async function compile(code, tools, timings, phase) {
  const fs = await timed(timings, 'filesystemClone', () => structuredClone(tools.fs));
  const now = new Date();
  fs['/main.cpp'] = {
    path: 'main.cpp', content: code, mode: 'string',
    timestamps: { access: now, modification: now, change: now },
  };
  phase('compiling');
  const clangStart = performance.now();
  const compilation = await timed(timings, 'compilation', () => startWasi(tools.compiler, compileFlags, fs, '', () => {
    timings.clangInstantiate = performance.now() - clangStart;
  }));
  if (compilation.overflow || compilation.result?.exitCode !== 0) {
    return { status: 'COMPILATION_ERROR', executionTimeMs: 0,
      compilerOutput: compilation.stderr || compilation.stdout || 'Не удалось скомпилировать программу C++.' };
  }
  phase('linking');
  const linkerStart = performance.now();
  const linking = await timed(timings, 'linking', () => startWasi(tools.linker, linkFlags, compilation.result.fs, '', () => {
    timings.linkerInstantiate = performance.now() - linkerStart;
  }));
  if (linking.overflow || linking.result?.exitCode !== 0) {
    return { status: 'COMPILATION_ERROR', executionTimeMs: 0,
      compilerOutput: linking.stderr || linking.stdout || 'Не удалось собрать программу C++.' };
  }
  const bytes = linking.result.fs['/program.wasm'];
  if (!bytes || bytes.mode !== 'binary' || bytes.content.byteLength > MAX_WASM) {
    return { status: 'COMPILATION_ERROR', executionTimeMs: 0,
      compilerOutput: 'Скомпилированная программа отсутствует или слишком велика.' };
  }
  return bytes.content;
}

async function evaluate({ code, inputs, cached, artifact, phase, report, timings }) {
  if (Buffer.byteLength(code) > 65_536 || inputs.length > 32 || inputs.some(input => Buffer.byteLength(input) > 16 * 1024)) throw new TypeError('Invalid C++ inputs');
  let module;
  timings.artifactHit = cached ? 1 : 0;
  if (cached) {
    module = cached.bytes
      ? await timed(timings, 'programWasmCompile', () => WebAssembly.compile(cached.bytes))
      : lastModule;
  } else {
    prepared ??= prepare(timings).catch(error => { prepared = undefined; throw error; });
    const tools = await prepared;
    const compiled = await compile(code, tools, timings, phase);
    if (!(compiled instanceof Uint8Array)) return compiled;
    module = await timed(timings, 'programWasmCompile', () => WebAssembly.compile(compiled));
    artifact(compiled, tools.version);
  }
  if (!module) throw new Error('Missing compiled module');
  lastModule = module;
  for (const input of inputs) {
    const start = performance.now();
    const { result, stdout, stderr, overflow } =
      await startWasi(module, ['program'], {}, input, () => phase('running'));
    const elapsed = performance.now() - start;
    timings.guest = (timings.guest ?? 0) + elapsed;
    const out = { output: stdout, stderr, executionTimeMs: Math.round(elapsed) };
    if (overflow) {
      report({ ...out, status: 'RUNTIME_ERROR', error: 'Превышен объём вывода программы' });
    } else if (result.exitCode !== 0) {
      report({ ...out, status: 'RUNTIME_ERROR', error: `Программа завершилась с ошибкой (код ${result.exitCode}).` });
    } else {
      report({ ...out, status: 'SUCCESS' });
    }
  }
}
sandboxBatch(evaluate, 'Не удалось выполнить программу в среде C++.', 230);
