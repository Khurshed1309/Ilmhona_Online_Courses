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
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          inviteCode: role === 'STUDENT' ? inviteCode : undefined,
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
      router.push(destination ?? (data.user.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard'));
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
              <span className={s.roleLabel} id="role-label">Роль на платформе</span>
              <div className="segmented" role="group" aria-labelledby="role-label" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                <button type="button" className={role === 'STUDENT' ? 'active' : ''} aria-pressed={role === 'STUDENT'} onClick={() => setRole('STUDENT')}>
                  Студент
                </button>
                <button type="button" className={role === 'TEACHER' ? 'active' : ''} aria-pressed={role === 'TEACHER'} onClick={() => setRole('TEACHER')}>
                  Преподаватель
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="name">Имя и фамилия</label>
              <input id="name" className="input" type="text" autoComplete="name" required placeholder="Фаридун Рахимов"
                value={name} onChange={(e) => setName(e.target.value)} />
            </div>

            <div className="field">
              <label htmlFor="email">Электронная почта</label>
              <input id="email" className="input" type="email" autoComplete="email" required placeholder="name@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <div className="field">
              <label htmlFor="password">Пароль</label>
              <input id="password" className="input" type="password" required minLength={8} maxLength={72} autoComplete="new-password" placeholder="Не меньше 8 символов"
                value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>

            {role === 'STUDENT' && (
              <div className="field">
                <label htmlFor="invite">Код группы (необязательно)</label>
                <input id="invite" className="input num" type="text" placeholder="Код от преподавателя"
                  value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} />
                <small className="subtle">Оставьте поле пустым, чтобы заниматься самостоятельно.</small>
              </div>
            )}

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
