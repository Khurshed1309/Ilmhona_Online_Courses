import { cookies } from 'next/headers';
import { AUTH_COOKIE_NAME } from '@/lib/auth';
import { authPost } from '@/lib/auth-security';

export const POST = authPost(async () => {
  (await cookies()).delete(AUTH_COOKIE_NAME);
  return { success: true };
});
