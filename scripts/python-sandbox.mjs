import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fetchWASIFS } from '@runno/sandbox';
import { startWasi } from './wasi-stdio.mjs';

const runtime = import.meta.resolve('@runno/sandbox');
const binary = new URL('./langs/python-3.11.3.wasm', runtime);
const library = new URL('./langs/python-3.11.3.tar.gz', runtime);
let prepared;

async function execute(request, onReady) {
  let output = '';
  let stderr = '';
  const result = (status, fields = {}) => ({ status, output, stderr, ...fields });

  try {
    const { code, input } = request ?? {};
    if (typeof code !== 'string' || typeof input !== 'string') throw new TypeError('Invalid sandbox request');

    prepared ??= Promise.all([
      fetchWASIFS(library.href),
      readFile(binary).then(bytes => WebAssembly.compile(bytes)),
    ]);
    const [libraryFiles, module] = await prepared;
    // WASI programs can mutate the virtual file system. Every run gets a fresh copy.
    const fs = structuredClone(libraryFiles);
    const now = new Date();
    fs['/main.py'] = {
      path: 'main.py',
      mode: 'string',
      content: code,
      timestamps: { access: now, modification: now, change: now },
    };
    const run = await startWasi(module, ['python', '-u', '/main.py'], fs, input, onReady);
    output = run.stdout;
    stderr = run.stderr;
    if (run.overflow) return result('RUNTIME_ERROR', { error: 'Программа превысила лимит вывода (64 КБ).' });
    if (run.result?.exitCode === 0) return result('SUCCESS');
    if (!stderr.includes('Traceback (most recent call last):')
      && /^(?:SyntaxError|IndentationError|TabError):/m.test(stderr)) {
      return result('COMPILATION_ERROR', { compilerOutput: stderr });
    }
    return result('RUNTIME_ERROR', { error: 'Программа завершилась с ошибкой.' });
  } catch {
    return result('RUNTIME_ERROR', { error: 'Не удалось выполнить программу Python.' });
  }
}

if (process.send) {
  process.on('disconnect', () => process.exit(0));
  process.on('message', async (request) => {
    const result = await execute(request, () => process.send({ type: 'running' }));
    process.send({ type: 'result', result });
  });
} else {
  const request = JSON.parse(readFileSync(0, 'utf8'));
  process.stdout.write(JSON.stringify(await execute(request)));
}
