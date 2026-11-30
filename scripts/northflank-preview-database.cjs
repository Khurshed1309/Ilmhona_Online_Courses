function assertNorthflankPreviewDatabase(env = process.env) {
  const expected = env.ILMHONA_NEON_PREVIEW_ENDPOINT;
  if (env.ILMHONA_NORTHFLANK_PREVIEW !== '1' || !/^ep-[a-z0-9-]+$/.test(expected ?? '')) {
    throw new Error('Set the dedicated Neon preview endpoint before starting.');
  }

  let pooled, direct;
  try {
    pooled = new URL(env.DATABASE_URL);
    direct = new URL(env.DATABASE_URL_UNPOOLED);
  } catch {
    throw new Error('Configure the pooled and direct URLs for the Neon preview database.');
  }

  const directHost = direct.hostname.split('.');
  const valid = url => ['postgresql:', 'postgres:'].includes(url.protocol) &&
    url.pathname === '/ilmhona_northflank_preview' &&
    Boolean(url.username && url.password) && url.searchParams.get('sslmode') === 'require' &&
    (!url.port || url.port === '5432');
  const suffix = directHost.slice(1).join('.');
  if (!valid(pooled) || !valid(direct) || !suffix.endsWith('.neon.tech') ||
      directHost[0] !== expected ||
      ![expected, expected + '-pooler'].some(host => pooled.hostname === host + '.' + suffix) ||
      pooled.username !== direct.username) {
    throw new Error('Refusing to initialize a database outside the dedicated Neon preview.');
  }
}
if (require.main === module) assertNorthflankPreviewDatabase();
module.exports = { assertNorthflankPreviewDatabase };
