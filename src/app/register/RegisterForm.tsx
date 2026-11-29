'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthForm, AuthInput, CodeInput, PasswordInput, Resend, Submit, authRequest, useAuthAction, useResend } from '@/components/AuthForm';
import s from '../auth.module.css';

export default function RegisterForm() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAuthAction();
  const resend = useResend();
  const send = () => void run(async () => {
    await authRequest('register', { action: 'send', email });
    resend.start();
    setSent(true);
  });

  return <>
    {sent ? <AuthForm key="finish" error={error} action={form => void run(async () => {
      await authRequest('register', { ...Object.fromEntries(form), action: 'confirm' });
      location.assign('/student/dashboard');
    })}>
      <p className={s.notice} role="status">Код отправлен на <strong>{email}</strong>. Он действует 10 минут.</p>
      <CodeInput />
      <AuthInput name="name" label="Как к вам обращаться?" autoComplete="given-name" required maxLength={100} />
      <PasswordInput create />
      <AuthInput name="inviteCode" label="Код группы (необязательно)" maxLength={80} />
      <Submit busy={busy}>Подтвердить и создать аккаунт</Submit>
      <Resend retry={send} seconds={resend.seconds} busy={busy} />
      <button type="button" className={s.textButton} disabled={busy} onClick={() => setSent(false)}>Изменить адрес</button>
    </AuthForm> : <AuthForm key="start" error={error} action={send}>
      <AuthInput name="email" label="Электронная почта" type="email" autoComplete="email"
        value={email} onChange={event => setEmail(event.target.value)} required maxLength={254} />
      <Submit busy={busy}>Отправить код</Submit>
    </AuthForm>}
    <p className={s.switch}>Уже есть аккаунт? <Link href="/login">Войти</Link></p>
  </>;
}
