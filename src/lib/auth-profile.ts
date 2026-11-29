import type { Prisma } from '@prisma/client';
import { AuthError } from './auth-security';

export function profileName(value: unknown) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 100) throw new AuthError('Укажите имя длиной до 100 символов.');
  return value.trim();
}

export async function groupFields(tx: Prisma.TransactionClient, value: unknown) {
  if (value === undefined || value === '') return {};
  if (typeof value !== 'string' || value.length > 80) throw new AuthError('Проверьте код группы.');
  const code = value.trim().toUpperCase();
  if (!code) return {};
  const group = await tx.group.findUnique({ where: { code }, select: { id: true } });
  if (!group) throw new AuthError('Код группы не найден. Проверьте его или оставьте поле пустым.');
  return { groupId: group.id, groupCode: code };
}
