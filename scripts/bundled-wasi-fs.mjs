import { fileURLToPath } from 'node:url';
import { list } from 'tar';

// This reads only the bundled runtime archives into virtual files. Never
// extract into a host directory or consume an archive supplied by a learner.
export async function readBundledWasiFs(asset) {
  const fs = Object.create(null);
  const now = new Date();
  let bytes = 0;
  let files = 0;
  await list({
    file: fileURLToPath(asset),
    async onEntry(entry) {
      if (entry.type !== 'File') return;
      const name = '/' + entry.path.replace(/^\/+/, '');
      if (name.split('/').some(part => part === '..' || part === '.') ||
          name.includes('\\') || Object.hasOwn(fs, name) ||
          entry.size > 8 * 1024 * 1024 || ++files > 1_024 ||
          (bytes += entry.size) > 32 * 1024 * 1024) {
        throw new Error('Invalid bundled WASI archive');
      }
      const content = await entry.bytes();
      if (content.byteLength !== entry.size) throw new Error('Incomplete bundled WASI file');
      fs[name] = {
        path: name,
        timestamps: { change: entry.mtime ?? now, access: entry.atime ?? now, modification: entry.mtime ?? now },
        mode: 'binary',
        content,
      };
    },
  });
  return fs;
}
