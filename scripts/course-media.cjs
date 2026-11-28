const { createHash } = require('node:crypto');

const imageHost = 'ucarecdn.stepik.net';
const videoHost = 'cdn.stepik.net';

function mediaKey(url, kind) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return null;
  if (kind === 'image' && (parsed.hostname !== imageHost || !/^\/[a-f0-9-]{36}\/$/i.test(parsed.pathname))) return null;
  if (kind === 'video' && (parsed.hostname !== videoHost || !/^\/video\/\d+\/\d+\/[a-f0-9]+\.mp4$/i.test(parsed.pathname))) return null;
  if (!['image', 'video'].includes(kind) || parsed.search || parsed.hash) return null;
  return createHash('sha256').update(parsed.href).digest('hex').slice(0, 24);
}

function mediaHref(url, kind) {
  const key = mediaKey(url, kind);
  return key ? '/learning-media/' + key : null;
}

module.exports = { mediaHref, mediaKey };
