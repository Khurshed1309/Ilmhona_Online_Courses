import jwt from 'jsonwebtoken';
import type { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { db } from './db';
import { sessionSecret } from './session-secret.cjs';

const TOKEN_NAME = 'cpp_auth_token';

export interface AuthenticatedUser {
  userId: string;
  email: string | null;
  login?: string | null;
  name: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  groupId: string | null;
  sessionVersion: number;
}

export function sessionsConfigured(): boolean {
  return Boolean(sessionSecret());
}

export function isUserRole(role: unknown): role is AuthenticatedUser['role'] {
  return role === 'STUDENT' || role === 'TEACHER' || role === 'ADMIN';
}

export function issueSession(
  response: NextResponse, userId: string, sessionVersion: number, role: AuthenticatedUser['role'],
) {
  const secret = sessionSecret();
  if (!secret) throw new Error('JWT_SECRET is required');
  const maxAge = ['corporate', 'render'].includes(process.env.ILMHONA_DEPLOYMENT ?? '') && role !== 'STUDENT'
    ? 8 * 60 * 60
    : 7 * 24 * 60 * 60;
  const token = jwt.sign({ userId, sessionVersion }, secret, {
    algorithm: 'HS256', audience: TOKEN_NAME, expiresIn: maxAge,
  });
  response.cookies.set(TOKEN_NAME, token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge,
  });
}

function verifyToken(token: string): { id: string; sessionVersion: number } | null {
  try {
    const secret = sessionSecret();
    if (!secret) return null;
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.userId !== 'string' || !payload.userId) return null;
    // Older cookies are valid for accounts whose sessions have not been revoked.
    if (payload.aud !== TOKEN_NAME && !(process.env.ILMHONA_DEPLOYMENT !== 'corporate' && payload.aud === undefined &&
      typeof payload.email === 'string' && typeof payload.name === 'string' && isUserRole(payload.role))) return null;
    const version = payload.sessionVersion ?? 0;
    if (!Number.isSafeInteger(version) || version < 0) return null;
    return { id: payload.userId, sessionVersion: version };
  } catch {
    return null;
  }
}

export async function permittedAccount(user: { id: string; role: string; isBlocked: boolean }): Promise<boolean> {
  if (user.isBlocked) return false;
  if (user.role === 'STUDENT') return true;
  if (!isUserRole(user.role)) return false;
  const owner = await db.platformOwner.findUnique({ where: { id: 'owner' }, select: { userId: true } });
  return !owner || (user.role === 'TEACHER' && owner.userId === user.id);
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_NAME)?.value;
  const session = token && verifyToken(token);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: session,
    select: { id: true, email: true, login: true, name: true, role: true, groupId: true, isBlocked: true, lastSeenAt:true },
  });
  if (!user || !isUserRole(user.role) || !(await permittedAccount(user))) return null;
  const cutoff = new Date(Date.now()-60*60*1000);
  if (user.role==='STUDENT' && (!user.lastSeenAt || user.lastSeenAt<cutoff)) {
    await db.$executeRaw`UPDATE "User" SET "lastSeenAt"=timezone('UTC',now()) WHERE id=${user.id}
      AND ("lastSeenAt" IS NULL OR "lastSeenAt"<${cutoff})`.catch(()=>{});
  }
  return { userId: user.id, email: user.email, login: user.login, name: user.name, role: user.role, groupId: user.groupId, sessionVersion: session.sessionVersion };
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

