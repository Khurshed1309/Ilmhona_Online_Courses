import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fetchWASIFS } from '@runno/sandbox';
import { startWasi } from './wasi-stdio.mjs';

const runtime = import.meta.resolve('@runno/sandbox');
const binary = new URL('./langs/python-3.11.3.wasm', runtime);
const library = new URL('./langs/python-3.11.3.tar.gz', runtime);
let output = '';
let stderr = '';

function emit(status, fields = {}) {
  // The parent receives one JSON message; student text stays inside its fields.
  process.stdout.write(JSON.stringify({ status, output, stderr, ...fields }));
}

try {
  const { code, input } = JSON.parse(readFileSync(0, 'utf8'));
  if (typeof code !== 'string' || typeof input !== 'string') {
    throw new TypeError('Invalid sandbox request');
  }
  const [fs, binaryBytes] = await Promise.all([fetchWASIFS(library.href), readFile(binary)]);
  const now = new Date();
  fs['/main.py'] = {
    path: 'main.py',
    mode: 'string',
    content: code,
    timestamps: { access: now, modification: now, change: now },
  };
  const run = await startWasi(binaryBytes, ['python', '-u', '/main.py'], fs, input);
  output = run.stdout;
  stderr = run.stderr;
  if (run.overflow) {
    emit('RUNTIME_ERROR', { error: 'Программа превысила лимит вывода (64 КБ).' });
  } else if (run.result?.exitCode === 0) {
    emit('SUCCESS');
  } else if (!stderr.includes('Traceback (most recent call last):') &&
      /^(?:SyntaxError|IndentationError|TabError):/m.test(stderr)) {
    emit('COMPILATION_ERROR', { compilerOutput: stderr });
  } else {
    emit('RUNTIME_ERROR', { error: 'Программа завершилась с ошибкой.' });
  }
} catch {
  emit('RUNTIME_ERROR', { error: 'Не удалось выполнить программу Python.' });
}
