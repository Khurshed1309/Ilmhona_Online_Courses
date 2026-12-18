import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return NextResponse.next();

  const site = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  const host = request.headers.get('host') ?? request.nextUrl.host;
  // Pin the public origin behind a trusted proxy; authenticated browser writes
  // must carry it when this mode is configured.
  const configured = process.env.ILMHONA_APP_ORIGIN;
  const authenticated = request.cookies.has('cpp_auth_token');
  const denied = configured
    ? origin !== configured && (Boolean(origin) || authenticated)
    : Boolean(origin && !matchesHost(origin, host));
  if (site === 'cross-site' || site === 'same-site' || denied) {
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

// Apply the same check to teacher Server Actions, not only API requests.
export const config = { matcher: ['/api/:path*', '/teacher/:path*'] };
