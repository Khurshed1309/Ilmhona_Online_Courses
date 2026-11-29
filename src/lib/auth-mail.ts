import { AuthError } from './auth-security';

export function emailEnabled() {
  return Boolean(process.env.RESEND_API_KEY && process.env.AUTH_FROM);
}

export async function sendAuthMail(email: string, purpose: 'code' | 'reset', value: string) {
  if (!emailEnabled()) throw new AuthError('Отправка писем временно недоступна.', 503);
  const subject = purpose === 'code' ? 'Код подтверждения Ilmhona' : 'Восстановление пароля Ilmhona';
  const description = purpose === 'code' ? 'Введите этот код на странице Ilmhona. Он действует 10 минут.' :
    'Откройте ссылку и задайте новый пароль. Ссылка действует 20 минут.';
  const escape = (text: string) => text.replace(/[&<>"']/g, mark => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[mark]!);
  const action = purpose === 'code'
    ? '<p style="font-size:34px;letter-spacing:8px;color:#5533a3;font-weight:bold">' + escape(value) + '</p>'
    : '<p><a style="display:inline-block;background:#5533a3;color:white;padding:12px 20px;border-radius:12px" href="' + escape(value) + '">Задать новый пароль</a></p>';
  const footer = 'Если вы не запрашивали это письмо, просто проигнорируйте его.';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + process.env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.AUTH_FROM, to: [email], subject, text: description + '\n\n' + value + '\n\n' + footer,
      html: '<div lang="ru" style="background:#f4efff;padding:26px;font:16px/1.5 Arial;color:#241942"><div style="margin:auto;max-width:540px;background:#fff;border-radius:20px;padding:26px"><b style="color:#5533a3">Ilmhona</b><h1 style="font-size:24px">' + subject + '</h1><p>' + description + '</p>' + action + '<p>' + footer + '</p></div></div>',
    }),
  });
  if (!response.ok) throw new AuthError('Отправка писем временно недоступна. Повторите позже.', 503);
}
