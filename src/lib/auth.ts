import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { db } from './db';
import { demoEmailAllowed } from './auth-demo';

const TOKEN_NAME = 'cpp_auth_token';
const SESSION_SECONDS = 7 * 24 * 60 * 60;
export const AUTH_COOKIE_NAME = TOKEN_NAME;

export interface UserJwtPayload {
  userId: string;
  email: string;
  name: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  groupId?: string | null;
}

export function sessionSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret === 'cpp_platform_fallback_secret_key_314159') throw new Error('JWT_SECRET is required');
  return secret;
}

export function sessionsConfigured(): boolean {
  try { return Boolean(sessionSecret()); } catch { return false; }
}

export function isUserRole(role: unknown): role is UserJwtPayload['role'] {
  return role === 'STUDENT' || role === 'TEACHER' || role === 'ADMIN';
}

export function authCookie(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const, path: '/', maxAge };
}

export async function createSession(user: { id: string; sessionVersion: number }) {
  const token = jwt.sign({ userId: user.id, sessionVersion: user.sessionVersion }, sessionSecret(),
    { algorithm: 'HS256', expiresIn: SESSION_SECONDS, audience: TOKEN_NAME });
  (await cookies()).set(TOKEN_NAME, token, authCookie(SESSION_SECONDS));
}

export async function readSession() {
  const token = (await cookies()).get(TOKEN_NAME)?.value;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, sessionSecret(), { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.userId !== 'string') return null;
    // Pre-migration cookies have no version. They remain valid until the first revocation.
    if (payload.aud !== TOKEN_NAME && !(payload.aud === undefined && payload.sessionVersion === undefined &&
      typeof payload.email === 'string' && isUserRole(payload.role))) return null;
    if (typeof payload.email === 'string' && !demoEmailAllowed(payload.email)) return null;
    const version = payload.sessionVersion ?? 0;
    if (!Number.isSafeInteger(version) || version < 0) return null;
    return { id: payload.userId, sessionVersion: version as number };
  } catch { return null; }
}

export async function getCurrentUser(): Promise<UserJwtPayload | null> {
  const session = await readSession();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: session,
    select: { id: true, email: true, name: true, role: true, groupId: true },
  });
  if (!user || !isUserRole(user.role) || !demoEmailAllowed(user.email)) return null;
  return { userId: user.id, email: user.email, name: user.name, role: user.role, groupId: user.groupId };
}
