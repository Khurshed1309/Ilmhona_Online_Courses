import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { db } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'cpp_platform_fallback_secret_key_314159';
const TOKEN_NAME = 'cpp_auth_token';

export interface UserJwtPayload {
  userId: string;
  email: string;
  name: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
  groupId?: string | null;
}

export function signToken(payload: UserJwtPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

export function verifyToken(token: string): UserJwtPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as UserJwtPayload;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<UserJwtPayload | null> {
  const cookieStore = cookies();
  const token = cookieStore.get(TOKEN_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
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

