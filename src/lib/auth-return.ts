const RETURN_ORIGIN = 'https://ilmhona.invalid';
const unsafeCharacters = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\\]/;
const studentPage = /^\/student\/(?:dashboard|progress|assignments(?:\/[a-zA-Z0-9_-]+)?|course(?:\/materials)?|lesson\/[a-zA-Z0-9_-]+)\/?$/;
const teacherPage = /^\/teacher\/(?:dashboard|students|matrix|assignments|review\/[a-zA-Z0-9_-]+)\/?$/;

/** Return only a known local page, never an API, auth page or external URL. */
export function safeAuthReturnTo(value: unknown, role?: string): string | null {
  if (typeof value !== 'string' || !value || value.length > 2048 || value.trim() !== value ||
      !value.startsWith('/') || value.startsWith('//')) return null;

  // Check escaped characters too; decoding must never turn a return URL into
  // a protocol-relative URL, a backslash path or a value containing controls.
  let inspected = value;
  for (;;) {
    if (unsafeCharacters.test(inspected) || inspected.startsWith('//')) return null;
    let decoded: string;
    try { decoded = decodeURIComponent(inspected); } catch { return null; }
    if (decoded === inspected) break;
    inspected = decoded;
  }

  try {
    const url = new URL(value, RETURN_ORIGIN);
    const path = value.split(/[?#]/, 1)[0];
    if (url.origin !== RETURN_ORIGIN || url.username || url.password || url.pathname !== path) return null;
    if (path !== '/account' && !studentPage.test(path) && !(teacherPage.test(path) && (role === undefined || role === 'TEACHER'))) return null;
    return value;
  } catch {
    return null;
  }
}

export function authHref(mode: 'login' | 'register', returnTo?: string | null): string {
  const safe = safeAuthReturnTo(returnTo);
  return `/${mode}${safe ? `?returnTo=${encodeURIComponent(safe)}` : ''}`;
}
