import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { readSession } from '@/lib/auth';
import { AuthError, authPost, emailAddress, rate, secretToken } from '@/lib/auth-security';

export const POST = authPost(async (_request, data) => {
  const session = await readSession();
  const admin = session && await db.user.findUnique({ where: session });
  if (admin?.role !== 'ADMIN') throw new AuthError('Доступ запрещён.', 403);
  await rate('teacher-approval', admin.id, 10, 15);
  if (!admin.emailVerifiedAt || typeof data.password !== 'string' || data.password.length > 256 || !await bcrypt.compare(data.password, admin.passwordHash)) {
    throw new AuthError('Подтвердите ваш адрес и укажите текущий пароль.', 403);
  }
  const email = emailAddress(data.email);
  await db.$transaction(async tx => {
    const student = await tx.user.findUnique({ where: { email, role: 'STUDENT', emailVerifiedAt: { not: null } } });
    if (!student) throw new AuthError('Нужен зарегистрированный ученик с подтверждённым адресом.', 404);
    await tx.user.update({ where: { id: student.id, role: 'STUDENT' },
      data: { role: 'TEACHER', profilePending: false, sessionVersion: { increment: 1 } } });
    await tx.group.create({ data: { teacherId: student.id, name: 'Учебная группа', code: 'GRP-' + secretToken().slice(0,16).toUpperCase() } });
  });
  return { success: true };
});
