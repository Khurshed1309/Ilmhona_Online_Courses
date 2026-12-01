import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { db } from './db';

const TOKEN_NAME = 'cpp_auth_token';

export interface UserJwtPayload {
  userId: string;
  email: string;
  name: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  groupId?: string | null;
}

const publicJwtValues = new Set([
  'cpp_platform_fallback_secret_key_314159',
  'ilmhona_cpp_education_platform_secret_key_2026',
]);

function sessionSecret(): string | undefined {
  const secret = process.env.JWT_SECRET?.trim();
  return secret && !publicJwtValues.has(secret) ? secret : undefined;
}

export function sessionsConfigured(): boolean {
  return Boolean(sessionSecret());
}

export function isUserRole(role: unknown): role is UserJwtPayload['role'] {
  return role === 'STUDENT' || role === 'TEACHER' || role === 'ADMIN';
}

export function signToken(payload: UserJwtPayload): string {
  const secret = sessionSecret();
  if (!secret) throw new Error('JWT_SECRET is required');
  return jwt.sign(payload, secret, { algorithm: 'HS256', expiresIn: '7d' });
}

export function verifyToken(token: string): UserJwtPayload | null {
  try {
    const secret = sessionSecret();
    if (!secret) return null;
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (typeof payload === 'string' || typeof payload.userId !== 'string' || !payload.userId
      || typeof payload.email !== 'string' || typeof payload.name !== 'string'
      || !isUserRole(payload.role)) return null;
    return payload as UserJwtPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<UserJwtPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_NAME)?.value;
  if (!token) return null;
  const session = verifyToken(token);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, role: true, groupId: true },
  });
  if (!user || !isUserRole(user.role)) return null;
  return { userId: user.id, email: user.email, name: user.name, role: user.role, groupId: user.groupId };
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

