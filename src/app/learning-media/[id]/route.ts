import beginnerMedia from '@/data/stepik-58852/media-origin.json';
import advancedMedia from '@/data/stepik-68343/media-origin.json';

const origins: Record<string, { url: string; kind: string }> = { ...beginnerMedia, ...advancedMedia };
// Keep this server-side fetch restricted even if a generated manifest changes.
const allowedHosts = new Set(['ucarecdn.stepik.net', 'cdn.stepik.net']);
const allowedTypes = /^(image\/(?:jpeg|png|gif|webp|avif|bmp|x-icon)|video\/mp4)(?:;|$)/i;
const responseHeaders = ['content-length', 'content-range', 'content-type', 'accept-ranges', 'etag', 'last-modified'];

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/.test(id) || !Object.hasOwn(origins, id)) return new Response(null, { status: 404 });
  const { url, kind } = origins[id];
  const range = request.headers.get('range');
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return new Response(null, { status: 416 });

  try {
    const target = new URL(url);
    if (process.env.ILMHONA_DISABLE_REMOTE_MEDIA === '1' || target.protocol !== 'https:'
      || !allowedHosts.has(target.hostname) || target.port || target.username || target.password) {
      return new Response(null, { status: 404 });
    }
    const upstream = await fetch(target, {
      headers: kind === 'video' && range ? { Range: range } : undefined,
      redirect: 'error',
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(45000)]),
      cache: 'no-store',
    });
    if (upstream.status === 416) {
      return new Response(null, { status: 416, headers: { 'Content-Range': upstream.headers.get('content-range') ?? 'bytes */*' } });
    }
    const type = upstream.headers.get('content-type') ?? '';
    if (!upstream.ok || !allowedTypes.test(type) || !type.toLowerCase().startsWith(kind + '/')) {
      await upstream.body?.cancel();
      return new Response(null, { status: 502 });
    }
    const headers = new Headers({
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    });
    for (const name of responseHeaders) {
      const value = upstream.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch {
    return new Response(null, { status: 502 });
  }
}
