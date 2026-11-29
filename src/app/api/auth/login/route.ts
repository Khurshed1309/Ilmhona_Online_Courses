import { demoEmailAllowed } from '@/lib/auth-demo';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { createSession, isUserRole } from '@/lib/auth';
import { AuthError, authPost, clientAddress, emailAddress, rate } from '@/lib/auth-security';

const placeholder = '$2a$10$qF3AifoeEj2hyIAGQs/9cOyE9YMz4R8UnY7bvq59RnnIGjei.dVV2';

export const POST = authPost(async (request, data) => {
  const email = emailAddress(data.email);
  const password = data.password;
  if (typeof password !== 'string' || !password || password.length > 256) throw new AuthError('Укажите пароль.');
  await rate('login-client', clientAddress(request), 90, 15);
  await rate('login-address', email, 10, 15);
  const user = !demoEmailAllowed(email) ? null : await db.user.findUnique({ where: { email }, include: { group: true } });
  const matched = await bcrypt.compare(password, user?.passwordHash ?? placeholder);
  if (!matched || !user || !isUserRole(user.role)) throw new AuthError('Неверный email или пароль.', 401);
  await createSession(user);
  return { success: true, user: {
    id: user.id, email: user.email, name: user.name, role: user.role, avatar: user.avatar,
    profilePending: user.profilePending, emailVerifiedAt: user.emailVerifiedAt,
    group: user.group ? { id: user.group.id, name: user.group.name, code: user.group.code } : null,
  } };
});
