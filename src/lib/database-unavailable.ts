import { NextResponse } from 'next/server';
import { isDatabaseUnavailable } from './database-connectivity.cjs';

export function databaseUnavailableResponse(error: unknown) {
  if (!isDatabaseUnavailable(error)) return null;
  return NextResponse.json({ error: 'Учебная база временно недоступна. Попробуйте позже.' }, {
    status: 503,
    headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
  });
}
