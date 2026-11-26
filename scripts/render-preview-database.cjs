function assertRenderPreviewDatabase(env = process.env) {
  let url;
  try {
    url = new URL(env.DATABASE_URL);
  } catch {
    throw new Error('A dedicated Render preview database is required.');
  }
  if (env.RENDER !== 'true' || env.ILMHONA_RENDER_PREVIEW !== 'stepik-pr10' ||
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !/^dpg-[a-z0-9-]+$/.test(url.hostname) ||
      (url.port && url.port !== '5432') ||
      url.pathname !== '/ilmhona_stepik_pr10_preview' ||
      url.username !== 'ilmhona_preview' || !url.password || url.search || url.hash ||
      env.DATABASE_URL !== env.DATABASE_URL_UNPOOLED) {
    throw new Error('Refusing to initialize a database outside the dedicated Render preview.');
  }
}

if (require.main === module) assertRenderPreviewDatabase();
module.exports = { assertRenderPreviewDatabase };
