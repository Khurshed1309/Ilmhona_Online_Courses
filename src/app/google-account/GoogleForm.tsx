'use client';

import { useState } from 'react';
import { AuthForm, CodeInput, PasswordInput, Resend, Submit, authRequest, useAuthAction, useResend } from '@/components/AuthForm';

export default function GoogleForm({ link, needsCode }: { link: boolean; needsCode: boolean }) {
  const { error, busy, run } = useAuthAction();
  const [sent, setSent] = useState(false);
  const resend = useResend();
  const send = () => void run(async () => {
    await authRequest('google/finish', { action: 'send' });
    resend.start();
    setSent(true);
  });
  return <AuthForm error={error} action={form => {
    if (needsCode && !sent) { send(); return; }
    void run(async () => {
      const { next } = await authRequest('google/finish', { ...Object.fromEntries(form), action: link ? 'link' : 'create' });
      location.assign(next);
    });
  }}>
    {link && (!needsCode || sent) && <><p>Введите пароль существующего аккаунта Ilmhona, чтобы подтвердить привязку.</p><PasswordInput /></>}
    {needsCode && (sent ? <CodeInput /> : <p>Подтвердите доступ к этому адресу кодом из письма.</p>)}
    <Submit busy={busy}>{needsCode && !sent ? 'Отправить код' : link ? 'Привязать Google и войти' : 'Создать аккаунт'}</Submit>
    {sent && <Resend retry={send} busy={busy} seconds={resend.seconds} />}
  </AuthForm>;
}
