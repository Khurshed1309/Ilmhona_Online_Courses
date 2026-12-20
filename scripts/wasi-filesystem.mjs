import { createReadStream } from 'node:fs';
import { entries } from 'tar';

// Assets are installed with the pinned runtime package. Keep archive entries in
// memory so the WASI guest sees a virtual filesystem and nothing is extracted.
export async function loadWasiFilesystem(archive) {
  const filesystem = {};
  for await (const entry of entries(createReadStream(archive))) {
    if (entry.type !== 'File') continue;
    const name = entry.path.startsWith('/') ? entry.path : '/' + entry.path;
    const mtime = entry.mtime ?? new Date();
    filesystem[name] = {
      path: name,
      mode: 'binary',
      // Each case clones the filesystem. Keep backing buffers independent of the archive chunks.
      content: Uint8Array.from(await entry.bytes()),
      timestamps: { access: entry.atime ?? mtime, modification: mtime, change: mtime },
    };
  }
  return filesystem;
}
