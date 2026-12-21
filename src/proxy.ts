import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return NextResponse.next();

  const site = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  const host = request.headers.get('host') ?? request.nextUrl.host;
  const deployment = process.env.ILMHONA_DEPLOYMENT;
  const trustedOrigin = process.env.ILMHONA_PUBLIC_ORIGIN ||
    (deployment === 'render' ? process.env.RENDER_EXTERNAL_URL : undefined);
  if (deployment === 'corporate' || (deployment === 'render' && trustedOrigin)) {
    if (!trustedOrigin || origin !== trustedOrigin || site === 'cross-site' || site === 'same-site') {
      console.warn(JSON.stringify({ event: 'api_origin_rejected' }));
      return NextResponse.json({ error: 'Источник запроса отклонён.' }, {
        status: 403, headers: { 'Cache-Control': 'no-store' },
      });
    }
    return NextResponse.next();
  }
  if (site === 'cross-site' || site === 'same-site' || (origin && !matchesHost(origin, host))) {
    return NextResponse.json({ error: 'Запрос с другого сайта отклонён.' }, {
      status: 403, headers: { 'Cache-Control': 'no-store' },
    });
  }
  return NextResponse.next();
}

function matchesHost(origin: string, host: string) {
  try {
    const url = new URL(origin);
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.host === host;
  } catch {
    return false;
  }
}

export const config = { matcher: '/api/:path*' };
