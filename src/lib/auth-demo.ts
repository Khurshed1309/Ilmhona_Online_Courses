export function demoEmailAllowed(email: string) {
  if (!['dmitry', 'teacher', 'elena', 'maxim', 'anna'].some(name => email === name + '@cpp-edu.ru')) return true;
  const origin = process.env.AUTH_ORIGIN || process.env.RENDER_EXTERNAL_URL || '';
  const preview = origin === 'https://ilmhona-stepik-pr10-preview.onrender.com' ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  return preview && process.env.AUTH_PREVIEW_DEMO === '1';
}
