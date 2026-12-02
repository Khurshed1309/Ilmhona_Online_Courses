'use client';

import { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { authHref, safeAuthReturnTo } from '@/lib/auth-return';
import { claimGuestDraftHandoff } from '@/lib/code-drafts';
import s from '../auth.module.css';

function RegisterForm() {
  const router = useRouter();
  const returnTo = safeAuthReturnTo(useSearchParams().get('returnTo'));

  const [name, setName] = useState('');
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (password !== confirmation) { setError('Пароли не совпадают'); return; }
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          login,
          password,
        }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setError(data.error || 'Ошибка при регистрации');
        setLoading(false);
        return;
      }

      const destination = safeAuthReturnTo(returnTo, data.user.role);
      claimGuestDraftHandoff(data.user.id, destination);
      router.push(destination ?? '/student/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(`Ошибка: ${err.message}`);
      setLoading(false);
    }
  };

  return (
      <div className={s.box}>
        <div className={`card ${s.card}`}>
          <div className={s.head}>
            <h1>Регистрация</h1>
            <p>{returnTo ? 'Создайте аккаунт и продолжите с того же места.' : 'Практика Python'}</p>
          </div>

          <form onSubmit={handleRegister} className={s.form}>
            {error && (
              <div className="alert alert-danger" role="alert"><ShieldAlert aria-hidden /><span>{error}</span></div>
            )}

            <div className="field">
              <label htmlFor="name">Имя и фамилия</label>
              <input id="name" className="input" type="text" autoComplete="name" required placeholder="Фаридун Рахимов"
                value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="field">
              <label htmlFor="login">Логин</label>
              <input id="login" className="input" type="text" autoComplete="username" autoCapitalize="none" spellCheck={false} required minLength={3} maxLength={32} pattern="[A-Za-z0-9][A-Za-z0-9_.\-]{2,31}" placeholder="python_student"
                value={login} onChange={(e) => setLogin(e.target.value)} />
              <small className="subtle">От 3 до 32 символов: латинские буквы, цифры, точка, дефис, подчёркивание.</small>
            </div>

            <div className="field">
              <label htmlFor="password">Пароль</label>
              <input id="password" className="input" type="password" required minLength={8} maxLength={72} autoComplete="new-password" placeholder="Не меньше 8 символов"
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            <div className="field">
              <label htmlFor="confirmation">Повторите пароль</label>
              <input id="confirmation" className="input" type="password" required minLength={8} maxLength={72} autoComplete="new-password"
                value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
            </div>

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg btn-block">
              {loading ? 'Создаём аккаунт…' : 'Создать аккаунт'}
            </button>
          </form>

          <div className={s.switch}>
            Уже есть аккаунт? <Link href={authHref('login', returnTo)}>Войти</Link>
          </div>
        </div>
      </div>
  );
}

export default function RegisterPage() {
  return <div className={s.screen}>
    <Suspense fallback={<div className="spinner" />}><RegisterForm /></Suspense>
  </div>;
}
