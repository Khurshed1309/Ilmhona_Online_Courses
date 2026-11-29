import { NextResponse } from 'next/server';
import { callbackUrl, challengeFor, googleEnabled, saveGoogleFlow } from '@/lib/auth-google';
import { appOrigin, clientAddress, rate, secretToken } from '@/lib/auth-security';

export async function GET(request: Request) {
  const origin = appOrigin(request);
  const failed = new URL('/login?google=unavailable', origin);
  if (!googleEnabled() || request.headers.get('sec-fetch-site') === 'cross-site') return NextResponse.redirect(failed);
  try {
    await rate('google-start', clientAddress(request), 40, 15);
    const flow = { state: secretToken(), nonce: secretToken(), verifier: secretToken() };
    await saveGoogleFlow(flow);
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.search = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!, redirect_uri: callbackUrl(request),
      response_type: 'code', scope: 'openid email profile', state: flow.state, nonce: flow.nonce,
      code_challenge: challengeFor(flow.verifier), code_challenge_method: 'S256', prompt: 'select_account',
    }).toString();
    return NextResponse.redirect(url);
  } catch { return NextResponse.redirect(failed); }
}
