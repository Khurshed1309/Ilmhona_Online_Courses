'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { UserRound, Key, ShieldAlert } from 'lucide-react';
import { authHref, safeAuthReturnTo } from '@/lib/auth-return';
import { claimGuestDraftHandoff } from '@/lib/code-drafts';
import s from '../auth.module.css';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeAuthReturnTo(searchParams.get('returnTo'));

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const login = async (loginName: string, loginPassword: string) => {
    if (loading) return;
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login: loginName, password: loginPassword }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setError(data.error || 'Ошибка входа');
        setLoading(false);
        return;
      }

      const destination = safeAuthReturnTo(returnTo, data.user.role);
      claimGuestDraftHandoff(data.user.id, destination);
      router.push(destination ?? (data.user.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard'));
      router.refresh();
    } catch (err: any) {
      setError(`Ошибка связи с сервером: ${err.message}`);
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    login(username, password);
  };

  return (
    <div className={s.box}>
      <div className={`card ${s.card}`}>
        <div className={s.head}>
          <h1>Вход</h1>
          <p>{returnTo ? 'Войдите, чтобы продолжить с того же места.' : 'Практика Python'}</p>
        </div>

        <form onSubmit={handleSubmit} className={s.form}>
          {error && (
            <div className="alert alert-danger" role="alert"><ShieldAlert aria-hidden /><span>{error}</span></div>
          )}

          <div className="field">
            <label htmlFor="login">Логин</label>
            <div className="input-icon">
              <UserRound />
              <input id="login" className="input" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required placeholder="Ваш логин"
                value={username} onChange={(e) => setUsername(e.target.value)} />
            </div>
          </div>

          <div className="field">
            <label htmlFor="password">Пароль</label>
            <div className="input-icon">
              <Key />
              <input id="password" className="input" type="password" autoComplete="current-password" required placeholder="••••••••"
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary btn-lg btn-block">
            {loading ? 'Входим…' : 'Войти'}
          </button>
        </form>

        <p className="muted">Если вы регистрировались раньше, можете войти по прежнему адресу почты. Свой логин можно посмотреть в настройках аккаунта.</p>
        <details><summary>Забыли логин или пароль?</summary><p>Обратитесь к преподавателю своей группы. После подтверждения личности он сможет найти ваш аккаунт и выдать временный пароль. После входа задайте новый пароль в настройках аккаунта.</p></details>
        <div className={s.switch}>
          Нет аккаунта? <Link href={authHref('register', returnTo)}>Зарегистрироваться</Link>
        </div>
      </div>

    </div>
  );
}

export default function LoginPage() {
  return (
    <div className={s.screen}>
      <Suspense fallback={<div className="spinner" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
