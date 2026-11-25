import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fetchWASIFS } from '@runno/sandbox';
import { WASI } from '@runno/wasi';

const runtime = import.meta.resolve('@runno/sandbox');
const binary = new URL('./langs/python-3.11.3.wasm', runtime);
const library = new URL('./langs/python-3.11.3.tar.gz', runtime);
const { code, input } = JSON.parse(readFileSync(0, 'utf8'));

const fs = await fetchWASIFS(library.href);
const now = new Date();
fs['/main.py'] = {
  path: 'main.py',
  mode: 'string',
  content: code,
  timestamps: { access: now, modification: now, change: now },
};

let output = '';
let diagnostic = '';
let position = 0;
let outputSize = 0;
const outputLimit = new Error('Превышен объём вывода программы');
const countOutput = (value) => {
  outputSize += Buffer.byteLength(value);
  if (outputSize > 64 * 1024) throw outputLimit;
};

try {
  const result = await WASI.start(new Response(await readFile(binary), {
    headers: { 'Content-Type': 'application/wasm' },
  }), {
    args: ['python', '/main.py'],
    env: {},
    fs,
    stdin(maxBytes) {
      if (position >= input.length) return null;
      let end = position;
      let size = 0;
      while (end < input.length) {
        const char = String.fromCodePoint(input.codePointAt(end));
        size += Buffer.byteLength(char);
        if (size > maxBytes) break;
        end += char.length;
      }
      const chunk = input.slice(position, end);
      position = end;
      return chunk;
    },
    stdout(value) { countOutput(value); output += value; },
    stderr(value) { countOutput(value); diagnostic += value; },
  });
  const status = result.exitCode === 0 ? 'SUCCESS'
    : /(?:SyntaxError|IndentationError|TabError):/.test(diagnostic) ? 'COMPILATION_ERROR'
    : 'RUNTIME_ERROR';
  process.stdout.write(JSON.stringify({
    status,
    output,
    ...(status === 'COMPILATION_ERROR' ? { compilerOutput: diagnostic }
      : status === 'RUNTIME_ERROR' ? { error: diagnostic || 'Python завершился с ошибкой' } : {}),
  }));
} catch (error) {
  const message = error === outputLimit ? error.message : 'Не удалось выполнить программу Python';
  process.stdout.write(JSON.stringify({ status: 'RUNTIME_ERROR', error: message }));
}
