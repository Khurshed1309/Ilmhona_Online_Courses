import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { db } from './db';

const TOKEN_NAME = 'cpp_auth_token';

export interface UserJwtPayload {
  userId: string;
  email: string | null;
  login?: string | null;
  name: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  groupId?: string | null;
}

function sessionSecret(): string | undefined {
  const secret = process.env.JWT_SECRET?.trim();
  return secret && secret !== 'cpp_platform_fallback_secret_key_314159' ? secret : undefined;
}

export function sessionsConfigured(): boolean {
  return Boolean(sessionSecret());
}

export function isUserRole(role: unknown): role is UserJwtPayload['role'] {
  return role === 'STUDENT' || role === 'TEACHER' || role === 'ADMIN';
}

export function signToken(payload: UserJwtPayload & { sessionVersion?: number }): string {
  const secret = sessionSecret();
  if (!secret) throw new Error('JWT_SECRET is required');
  return jwt.sign({ userId: payload.userId, sessionVersion: payload.sessionVersion ?? 0 }, secret, { algorithm: 'HS256', audience: TOKEN_NAME, expiresIn: '7d' });
}

function verifyToken(token: string): { id: string; sessionVersion: number } | null {
  try {
    const secret = sessionSecret();
    if (!secret) return null;
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.userId !== 'string' || !payload.userId) return null;
    // Honor session revocations that happened before the rollback.
    if (payload.aud !== TOKEN_NAME && !(payload.aud === undefined &&
      typeof payload.email === 'string' && typeof payload.name === 'string' && isUserRole(payload.role))) return null;
    const version = payload.sessionVersion ?? 0;
    if (!Number.isSafeInteger(version) || version < 0) return null;
    return { id: payload.userId, sessionVersion: version };
  } catch {
    return null;
  }
}

/** A stored role is necessary, but never sufficient, for teacher access. */
export async function permittedAccount(user: { id: string; role: string; isBlocked: boolean }): Promise<boolean> {
  if (user.isBlocked) return false;
  if (user.role === 'STUDENT') return true;
  if (user.role !== 'TEACHER') return false;
  const owner = await db.platformOwner.findUnique({ where: { id: 'owner' }, select: { userId: true } });
  return owner?.userId === user.id;
}

export async function getCurrentUser(): Promise<UserJwtPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_NAME)?.value;
  const session = token && verifyToken(token);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: session,
    select: { id: true, email: true, login: true, name: true, role: true, groupId: true, isBlocked: true },
  });
  if (!user || user.isBlocked || !isUserRole(user.role) || !(await permittedAccount(user))) return null;
  return { userId: user.id, email: user.email, login: user.login, name: user.name, role: user.role, groupId: user.groupId };
}

export async function getCurrentUserWithProfile() {
  const session = await getCurrentUser();
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    include: {
      group: true,
      achievements: {
        include: {
          achievement: true,
        },
      },
    },
  });
  return user;
}

export const AUTH_COOKIE_NAME = TOKEN_NAME;

