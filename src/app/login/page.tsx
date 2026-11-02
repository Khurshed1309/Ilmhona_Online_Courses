'use client';

import { Suspense, useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Code2, LogIn, Key, Mail, ShieldAlert, Sparkles, ArrowRight } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const demo = searchParams.get('demo');
    if (demo === 'teacher') {
      quickLogin('teacher@cpp-edu.ru', 'teacher123');
    } else if (demo === 'student') {
      quickLogin('dmitry@cpp-edu.ru', 'student123');
    }
  }, [searchParams]);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok || data.error) {
        setError(data.error || 'Ошибка входа');
        setLoading(false);
        return;
      }

      if (data.user.role === 'TEACHER') {
        router.push('/teacher/dashboard');
      } else {
        router.push('/student/dashboard');
      }
      router.refresh();
    } catch (err: any) {
      setError(`Ошибка связи с сервером: ${err.message}`);
      setLoading(false);
    }
  };

  const quickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: demoPass }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error || 'Ошибка входа');
        setLoading(false);
        return;
      }

      if (data.user.role === 'TEACHER') {
        router.push('/teacher/dashboard');
      } else {
        router.push('/student/dashboard');
      }
      router.refresh();
    } catch (err: any) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Brand header */}
      <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', fontSize: '2.4rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
          <span style={{ color: 'var(--text-1)' }}>ilm</span>
          <span style={{ color: 'var(--accent)' }}>hona</span>
        </div>
        <h1 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: 'var(--text-1)' }}>
          Вход в образовательную платформу
        </h1>
        <p style={{ fontSize: 12.5, color: 'var(--text-2)', margin: 0 }}>
          Курс «C++ для начинающих» · Центр Ilmhona
        </p>
      </div>

      {/* Demo Quick Logins Box */}
      <div style={{
        background: 'var(--surface-1)',
        border: '1px solid var(--border)',
        borderRadius: 12,
        padding: '16px',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: 'var(--text-1)' }}>
          <Sparkles style={{ width: 14, height: 14, color: '#f59e0b' }} />
          <span>Быстрый вход для проверки (демо-аккаунты):</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            onClick={() => quickLogin('teacher@cpp-edu.ru', 'teacher123')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              borderRadius: 8,
              border: '1px solid rgba(168, 85, 247, 0.3)',
              background: 'rgba(168, 85, 247, 0.08)',
              color: 'var(--text-1)',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'background 0.12s',
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#a855f7' }}>Преподаватель</div>
              <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>teacher@cpp-edu.ru</div>
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, color: '#a855f7', background: 'rgba(168, 85, 247, 0.15)', padding: '3px 8px', borderRadius: 5 }}>
              Войти →
            </span>
          </button>

          <button
            type="button"
            onClick={() => quickLogin('dmitry@cpp-edu.ru', 'student123')}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 14px',
              borderRadius: 8,
              border: '1px solid rgba(34, 197, 94, 0.3)',
              background: 'rgba(34, 197, 94, 0.08)',
              color: 'var(--text-1)',
              cursor: 'pointer',
              textAlign: 'left',
              transition: 'background 0.12s',
            }}
          >
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--success)' }}>Студент (Дмитрий)</div>
              <div style={{ fontSize: 11, color: 'var(--text-2)', fontFamily: 'var(--font-mono)' }}>dmitry@cpp-edu.ru</div>
            </div>
            <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--success)', background: 'rgba(34, 197, 94, 0.15)', padding: '3px 8px', borderRadius: 5 }}>
              Войти →
            </span>
          </button>
        </div>
      </div>

      {/* Login Card */}
      <div style={{
        background: 'var(--surface-1)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: 16,
        boxShadow: '0 4px 24px rgba(0,0,0,0.06)',
      }}>
        {error && (
          <div style={{
            padding: '10px 12px',
            borderRadius: 8,
            fontSize: 12,
            background: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            color: 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}>
            <ShieldAlert style={{ width: 16, height: 16, flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>
              Электронная почта
            </label>
            <div style={{ position: 'relative' }}>
              <Mail style={{ width: 15, height: 15, color: 'var(--text-3)', position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="email"
                required
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text-1)',
                  fontSize: 13,
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>
              Пароль
            </label>
            <div style={{ position: 'relative' }}>
              <Key style={{ width: 15, height: 15, color: 'var(--text-3)', position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 36px',
                  borderRadius: 8,
                  border: '1px solid var(--border)',
                  background: 'var(--surface-2)',
                  color: 'var(--text-1)',
                  fontSize: 13,
                  outline: 'none',
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '11px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              border: 'none',
              background: 'var(--accent)',
              color: '#ffffff',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.6 : 1,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              boxShadow: '0 2px 10px rgba(0,168,232,0.25)',
              marginTop: 4,
            }}
          >
            <LogIn style={{ width: 15, height: 15 }} />
            <span>{loading ? 'Вход в аккаунт...' : 'Войти в платформу'}</span>
          </button>
        </form>

        <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, textAlign: 'center', fontSize: 12, color: 'var(--text-2)' }}>
          Еще нет аккаунта?{' '}
          <Link href="/register" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
            Зарегистрироваться
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 80px)', padding: '20px', background: 'var(--surface-0)' }}>
      <Suspense fallback={<div style={{ fontSize: 12, color: 'var(--text-3)' }}>Загрузка формы входа...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
