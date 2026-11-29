'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';
import { AuthForm, PasswordInput, Submit, authRequest, useAuthAction } from '@/components/AuthForm';
import s from '../auth.module.css';

export default function ResetPassword() {
  const [token, setToken] = useState<string | null>(null);
  const { busy, error, run } = useAuthAction();
  useEffect(() => {
    const value = location.hash.slice(1);
    if (value) history.replaceState(null, '', location.pathname);
    setToken(value);
  }, []);
  return <AuthCard title="Задать новый пароль">
    {token === null ? <p role="status">Проверяем ссылку…</p> : token ? <AuthForm error={error} action={form => void run(async () => {
      await authRequest('password', { action: 'confirm', password: form.get('password'), token });
      location.assign('/login');
    })}>
      <PasswordInput create label="Новый пароль" />
      <Submit busy={busy}>Сохранить пароль</Submit>
    </AuthForm> : <p className={s.notice}>Откройте ссылку из письма или запросите новую, если она истекла.</p>}
    <p className={s.switch}><Link href="/forgot-password">Запросить новую ссылку</Link></p>
  </AuthCard>;
}
