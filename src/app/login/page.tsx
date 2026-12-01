'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Mail, Key, ShieldAlert, ArrowRight, Sparkles } from 'lucide-react';
import { authHref, safeAuthReturnTo } from '@/lib/auth-return';
import { claimGuestDraftHandoff } from '@/lib/code-drafts';
import s from '../auth.module.css';

const demoAccounts = [
  { label: 'Студент · Дмитрий Иванов', email: 'dmitry@cpp-edu.ru', password: 'student123', initials: 'ДИ', tone: 'student' },
  { label: 'Преподаватель · Алексей Смирнов', email: 'teacher@cpp-edu.ru', password: 'teacher123', initials: 'АС', tone: 'teacher' },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = safeAuthReturnTo(searchParams.get('returnTo'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const demo = searchParams.get('demo');
    if (demo === 'teacher') {
      login('teacher@cpp-edu.ru', 'teacher123');
    } else if (demo === 'student') {
      login('dmitry@cpp-edu.ru', 'student123');
    }
  }, [searchParams]);

  const login = async (loginEmail: string, loginPassword: string) => {
    setEmail(loginEmail);
    setPassword(loginPassword);
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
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
    login(email, password);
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
            <label htmlFor="email">Электронная почта</label>
            <div className="input-icon">
              <Mail />
              <input id="email" className="input" type="email" autoComplete="email" required placeholder="name@example.com"
                value={email} onChange={(e) => setEmail(e.target.value)} />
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

        <div className={s.switch}>
          Нет аккаунта? <Link href={authHref('register', returnTo)}>Зарегистрироваться</Link>
        </div>
      </div>

      <div className={`card ${s.demo}`}>
        <p><Sparkles size={15} /> Быстрый вход для проверки (демо-аккаунты)</p>
        {demoAccounts.map((a) => (
          <button key={a.email} type="button" className={`${s.demoRow} ${a.tone === 'teacher' ? s.demoTeacher : s.demoStudent}`} onClick={() => login(a.email, a.password)} disabled={loading}>
            <span className="avatar">{a.initials}</span>
            <span><b>{a.label}</b><small>{a.email}</small></span>
            <ArrowRight />
          </button>
        ))}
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
