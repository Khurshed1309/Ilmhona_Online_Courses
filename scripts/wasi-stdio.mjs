import { WASI } from '@runno/wasi';

export const MAX_IO = 64 * 1024;
const OUTPUT_LIMIT = new Error('Превышен объём вывода программы');

// Runno's stdio string adapters decode/encode each iovec separately. WASI
// reads/writes bytes; a single UTF-8 character may span several iovecs.
export async function startWasi(binary, args, fs, input = '', onReady) {
  const wasi = new WASI({ args, fs, env: {} });
  const imports = wasi.getImportObject();
  const inputBytes = Buffer.from(input, 'utf8');
  const streams = [Buffer.alloc(MAX_IO), Buffer.alloc(MAX_IO)];
  const positions = [0, 0];
  let inputPosition = 0;
  let memory;

  function vectors(offset, count, bytesWritten, visit) {
    if (count < 0 || count > 1024) return 28; // __WASI_ERRNO_INVAL
    const view = new DataView(memory.buffer);
    const begin = offset >>> 0;
    const end = bytesWritten >>> 0;
    if (end + 4 > view.byteLength || begin + count * 8 > view.byteLength) return 21;
    // Snapshot every iovec before modifying any guest memory.
    const slices = [];
    for (let i = 0; i < count; i++) {
      const p = begin + i * 8;
      const offset = view.getUint32(p, true);
      const length = view.getUint32(p + 4, true);
      if (offset + length > view.byteLength) return 21; // FAULT
      slices.push([offset, length]);
    }
    let total = 0;
    for (const [offset, length] of slices) total += visit(new Uint8Array(memory.buffer, offset, length));
    view.setUint32(end, total, true);
    return 0;
  }

  for (const api of Object.values(imports)) {
    const read = api.fd_read;
    const write = api.fd_write;
    api.fd_read = (fd, offset, count, readSize) => fd !== 0
      ? read(fd, offset, count, readSize)
      : vectors(offset, count, readSize, (destination) => {
        const length = Math.min(destination.length, inputBytes.length - inputPosition);
        destination.set(inputBytes.subarray(inputPosition, inputPosition + length));
        inputPosition += length;
        return length;
      });
    api.fd_write = (fd, offset, count, writtenSize) => fd !== 1 && fd !== 2
      ? write(fd, offset, count, writtenSize)
      : vectors(offset, count, writtenSize, (source) => {
        const stream = fd - 1;
        const accepted = Math.min(MAX_IO - positions[0] - positions[1], source.length);
        streams[stream].set(source.subarray(0, accepted), positions[stream]);
        positions[stream] += accepted;
        if (accepted !== source.length) throw OUTPUT_LIMIT;
        return accepted;
      });
  }

  const bytes = binary instanceof WebAssembly.Module
    ? { module: binary, instance: await WebAssembly.instantiate(binary, imports) }
    : await WebAssembly.instantiate(binary, imports);
  memory = bytes.instance.exports.memory;
  onReady?.();
  let result;
  let overflow = false;
  try {
    result = wasi.start(bytes);
  } catch (error) {
    if (error !== OUTPUT_LIMIT) throw error;
    overflow = true;
  }
  return {
    result,
    overflow,
    stdout: streams[0].subarray(0, positions[0]).toString('utf8'),
    stderr: streams[1].subarray(0, positions[1]).toString('utf8'),
  };
}

