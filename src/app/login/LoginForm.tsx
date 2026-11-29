'use client';

import Link from 'next/link';
import { AuthForm, AuthInput, PasswordInput, Submit, authRequest, useAuthAction } from '@/components/AuthForm';
import s from '../auth.module.css';

export default function LoginForm() {
  const { busy, error, run } = useAuthAction();
  return <>
    <AuthForm error={error} action={form => void run(async () => {
      const { user } = await authRequest('login', Object.fromEntries(form));
      location.assign(user.profilePending ? '/account?setup=1' : user.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard');
    })}>
      <AuthInput name="email" label="Электронная почта" type="email" autoComplete="username" required />
      <PasswordInput />
      <Link href="/forgot-password" className={s.link}>Забыли пароль?</Link>
      <Submit busy={busy}>Войти</Submit>
    </AuthForm>
    <p className={s.switch}>Впервые на платформе? <Link href="/register">Создать аккаунт</Link></p>
  </>;
}
