import { NextResponse, type NextRequest } from 'next/server';

export function proxy(request: NextRequest) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return NextResponse.next();

  const site = request.headers.get('sec-fetch-site');
  const origin = request.headers.get('origin');
  const host = request.headers.get('host') ?? request.nextUrl.host;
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
