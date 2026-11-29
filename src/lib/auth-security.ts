import { createHmac, randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { db } from './db';
import { sessionSecret } from './auth';

export class AuthError extends Error {
  constructor(message: string, public status = 400) { super(message); }
}

export const secretToken = () => randomBytes(32).toString('base64url');
export const digest = (scope: string, value: string) =>
  createHmac('sha256', sessionSecret()).update(JSON.stringify([scope, value])).digest('hex');

export function appOrigin(request: Request) {
  const configured = process.env.AUTH_ORIGIN || process.env.RENDER_EXTERNAL_URL;
  if (configured) return new URL(configured).origin;
  const fallback = new URL(request.url);
  if (['localhost', '127.0.0.1'].includes(fallback.hostname)) return fallback.origin;
  throw new AuthError('Вход временно недоступен.', 503);
}

export function authPost(handler: (request: Request, data: Record<string, unknown>) => Promise<unknown>) {
  return async (request: Request) => {
    try {
      if (request.headers.get('sec-fetch-site') === 'cross-site' ||
          (request.headers.has('origin') && request.headers.get('origin') !== appOrigin(request)) ||
          !request.headers.get('content-type')?.split(';')[0].match(/^application\/json$/i)) {
        throw new AuthError('Запрос отклонён.', 403);
      }
      const reader = request.body?.getReader();
      if (!reader) throw new AuthError('Некорректный запрос.');
      let input = '';
      let bytes = 0;
      const decoder = new TextDecoder();
      try {
        for (;;) {
          const part = await reader.read();
          if (part.done) break;
          if ((bytes += part.value.byteLength) > 8192) {
            await reader.cancel();
            throw new AuthError('Запрос слишком большой.', 413);
          }
          input += decoder.decode(part.value, { stream: true });
        }
      } finally { reader.releaseLock(); }
      const data: unknown = JSON.parse(input + decoder.decode());
      if (!data || typeof data !== 'object' || Array.isArray(data)) throw new AuthError('Некорректный запрос.');
      return NextResponse.json(await handler(request, data as Record<string, unknown>), { headers: { 'Cache-Control': 'no-store' } });
    } catch (error) {
      if (error instanceof AuthError || error instanceof SyntaxError) {
        return NextResponse.json({ error: error instanceof AuthError ? error.message : 'Некорректный запрос.' },
          { status: error instanceof AuthError ? error.status : 400, headers: { 'Cache-Control': 'no-store' } });
      }
      if ((error as { code?: string })?.code === 'P2002') {
        return NextResponse.json({ error: 'Не удалось завершить действие. Войдите в существующий аккаунт или начните заново.' }, { status: 409 });
      }
      console.error('Authentication request failed', { type: error instanceof Error ? error.name : 'unknown' });
      return NextResponse.json({ error: 'Сервис временно недоступен. Повторите позже.' }, { status: 503 });
    }
  };
}

export function emailAddress(value: unknown) {
  if (typeof value !== 'string' || value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    throw new AuthError('Проверьте адрес электронной почты.');
  }
  return value.trim().toLowerCase();
}

export function newPassword(value: unknown) {
  if (typeof value !== 'string' || [...value].length < 12 || Buffer.byteLength(value) > 72) {
    throw new AuthError('Пароль должен содержать от 12 символов и занимать не более 72 байт.');
  }
  return value;
}

export async function rate(scope: string, key: string, limit: number, minutes: number) {
  const id = digest('rate:' + scope, key);
  const rows = await db.$queryRaw<{ count: number }[]>`
    INSERT INTO "AuthRateLimit" ("id", "count", "expiresAt") VALUES (${id}, 1, (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') + make_interval(mins => ${minutes}::integer))
    ON CONFLICT ("id") DO UPDATE SET
      "count" = CASE WHEN "AuthRateLimit"."expiresAt" <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') THEN 1 ELSE "AuthRateLimit"."count" + 1 END,
      "expiresAt" = CASE WHEN "AuthRateLimit"."expiresAt" <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') THEN EXCLUDED."expiresAt" ELSE "AuthRateLimit"."expiresAt" END
    WHERE "AuthRateLimit"."expiresAt" <= (CURRENT_TIMESTAMP AT TIME ZONE 'UTC') OR "AuthRateLimit"."count" < ${limit}
    RETURNING "count"`;
  if (!rows.length) throw new AuthError('Слишком много попыток. Повторите позже.', 429);
}

export function clientAddress(request: Request) {
  // Render appends the connecting address to the forwarded chain.
  if (process.env.RENDER === 'true') return request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim().slice(0, 64) || 'unknown';
  return 'unknown';
}
