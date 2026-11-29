import { createHash } from 'node:crypto';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { authCookie, sessionSecret } from './auth';
import { AuthError, appOrigin } from './auth-security';

const issuer = 'https://accounts.google.com';
const handshake = 'ilmhona_google_flow';
const grant = 'ilmhona_google_grant';

export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const callbackUrl = (request: Request) => appOrigin(request) + '/api/auth/google/callback';
export const challengeFor = (verifier: string) => createHash('sha256').update(verifier).digest('base64url');

type Flow = { state: string; nonce: string; verifier: string };
export type GoogleIdentity = { subject: string; email: string; name: string; authoritative: boolean };

async function write(name: string, data: object) {
  (await cookies()).set(name, jwt.sign(data, sessionSecret(), { algorithm: 'HS256', audience: name, expiresIn: 600 }), authCookie(600));
}

async function read<T>(name: string, consume: boolean): Promise<T> {
  const jar = await cookies();
  const token = jar.get(name)?.value;
  if (consume) jar.delete(name);
  try {
    if (!token) throw new Error();
    return jwt.verify(token, sessionSecret(), { algorithms: ['HS256'], audience: name }) as T;
  } catch { throw new AuthError('Сеанс Google истёк. Начните вход заново.', 401); }
}

export const saveGoogleFlow = (flow: Flow) => write(handshake, flow);
export const takeGoogleFlow = () => read<Flow>(handshake, true);
export const saveGoogleGrant = (identity: GoogleIdentity) => write(grant, identity);
export const readGoogleGrant = () => read<GoogleIdentity>(grant, false);
export async function clearGoogleGrant() { (await cookies()).delete(grant); }

const verifier = new OAuth2Client({
  issuers: [issuer, 'accounts.google.com'],
  transporterOptions: {
    timeout: 8000,
    fetchImplementation: (input, init) => fetch(input, init),
  },
});

export async function googleIdentity(request: Request, code: string, flow: Flow): Promise<GoogleIdentity> {
  const clientId = process.env.GOOGLE_CLIENT_ID!;
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    body: new URLSearchParams({ code, client_id: clientId, client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: callbackUrl(request), code_verifier: flow.verifier, grant_type: 'authorization_code' }),
  });
  if (!response.ok) throw new AuthError('Google не подтвердил вход.');
  const { id_token: token } = await response.json();
  const envelope = typeof token === 'string' ? jwt.decode(token, { complete: true }) : null;
  if (envelope?.header.alg !== 'RS256' || !envelope.header.kid) throw new Error('Invalid OIDC token header');
  const ticket = await verifier.verifyIdToken({ idToken: token, audience: clientId });
  const claims = ticket.getPayload();
  if (!claims || claims.nonce !== flow.nonce ||
      typeof claims.exp !== 'number' || claims.exp <= Date.now() / 1000 || typeof claims.iat !== 'number' ||
      Math.abs(Date.now() / 1000 - claims.iat) > 600 ||
      (claims.azp !== undefined && claims.azp !== clientId) ||
      (Array.isArray(claims.aud) && claims.aud.length > 1 && claims.azp !== clientId) ||
      typeof claims.sub !== 'string' || !claims.sub || claims.sub.length > 255 ||
      typeof claims.email !== 'string') throw new Error('Invalid OIDC claims');
  const email = claims.email.toLowerCase();
  const authoritative = claims.email_verified === true && (email.endsWith('@gmail.com') ||
    (typeof claims.hd === 'string' && email.endsWith('@' + claims.hd.toLowerCase())));
  return { subject: claims.sub, email, authoritative,
    name: typeof claims.name === 'string' ? claims.name.trim().slice(0, 100) || 'Ученик' : 'Ученик' };
}
