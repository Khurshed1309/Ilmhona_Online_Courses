'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';
import { AuthForm, AuthInput, Submit, authRequest, useAuthAction } from '@/components/AuthForm';
import s from '../auth.module.css';

export default function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useAuthAction();
  return <AuthCard title="Восстановить пароль" intro="Укажите подтверждённый адрес аккаунта.">
    {sent ? <p className={s.notice} role="status">Если адрес подтверждён, на него придёт ссылка. Проверьте также папку «Спам».</p>
      : <AuthForm error={error} action={form => void run(async () => {
        await authRequest('password', { ...Object.fromEntries(form), action: 'send' });
        setSent(true);
      })}>
        <AuthInput name="email" label="Электронная почта" type="email" autoComplete="email" required />
        <Submit busy={busy}>Отправить ссылку</Submit>
      </AuthForm>}
    <p className={s.switch}><Link href="/login">Вернуться ко входу</Link></p>
  </AuthCard>;
}
