const { execve } = require('node:process');
const { sessionSecret } = require('../src/lib/session-secret.cjs');

const origin = process.env.ILMHONA_PUBLIC_ORIGIN;
const database = process.env.DATABASE_URL;
const secret = sessionSecret();
if (!secret || Buffer.byteLength(secret) < 32 || !database || !process.env.ILMHONA_RUNNER_SOCKET) {
  console.error('Configure corporate JWT_SECRET, DATABASE_URL and ILMHONA_RUNNER_SOCKET.');
  process.exit(1);
}
try {
  const parsed = new URL(origin);
  if (parsed.protocol !== 'https:' || parsed.origin !== origin) throw new Error('Invalid origin');
} catch {
  console.error('Set ILMHONA_PUBLIC_ORIGIN to the canonical HTTPS origin.');
  process.exit(1);
}
execve(process.execPath, [process.execPath, 'node_modules/next/dist/bin/next', 'start', '-H', '0.0.0.0'], process.env);
