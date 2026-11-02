'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Code2, UserPlus, Mail, Key, User, Users, ShieldAlert } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [inviteCode, setInviteCode] = useState('CPP2026');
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

      if (data.user.role === 'TEACHER') {
        router.push('/teacher/dashboard');
      } else {
        router.push('/student/dashboard');
      }
      router.refresh();
    } catch (err: any) {
      setError(`Ошибка: ${err.message}`);
      setLoading(false);
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 'calc(100vh - 80px)', padding: '20px', background: 'var(--surface-0)' }}>
      <div style={{ width: '100%', maxWidth: 440, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', fontSize: '2.4rem', fontWeight: 900, letterSpacing: '-0.03em' }}>
            <span style={{ color: 'var(--text-1)' }}>ilm</span>
            <span style={{ color: 'var(--accent)' }}>hona</span>
          </div>
          <h1 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: 'var(--text-1)' }}>
            Регистрация в системе
          </h1>
          <p style={{ fontSize: 12.5, color: 'var(--text-2)', margin: 0 }}>
            Курс «C++ для начинающих» · Центр Ilmhona
          </p>
        </div>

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

          <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Role Switcher */}
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>
                Ваша роль на платформе
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => setRole('STUDENT')}
                  style={{
                    padding: '8px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    borderRadius: 8,
                    border: '1px solid',
                    cursor: 'pointer',
                    transition: 'all 0.12s',
                    background: role === 'STUDENT' ? 'var(--accent)' : 'var(--surface-2)',
                    color: role === 'STUDENT' ? '#ffffff' : 'var(--text-2)',
                    borderColor: role === 'STUDENT' ? 'var(--accent)' : 'var(--border)',
                  }}
                >
                  Студент
                </button>
                <button
                  type="button"
                  onClick={() => setRole('TEACHER')}
                  style={{
                    padding: '8px 12px',
                    fontSize: 12,
                    fontWeight: 700,
                    borderRadius: 8,
                    border: '1px solid',
                    cursor: 'pointer',
                    transition: 'all 0.12s',
                    background: role === 'TEACHER' ? 'var(--accent)' : 'var(--surface-2)',
                    color: role === 'TEACHER' ? '#ffffff' : 'var(--text-2)',
                    borderColor: role === 'TEACHER' ? 'var(--accent)' : 'var(--border)',
                  }}
                >
                  Преподаватель
                </button>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>
                Имя и фамилия
              </label>
              <div style={{ position: 'relative' }}>
                <User style={{ width: 15, height: 15, color: 'var(--text-3)', position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  required
                  placeholder="Алексей Смирнов"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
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
                Пароль (не менее 6 символов)
              </label>
              <div style={{ position: 'relative' }}>
                <Key style={{ width: 15, height: 15, color: 'var(--text-3)', position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="password"
                  required
                  minLength={6}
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

            {role === 'STUDENT' && (
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-2)', marginBottom: 6 }}>
                  Код группы (инвайт)
                </label>
                <div style={{ position: 'relative' }}>
                  <Users style={{ width: 15, height: 15, color: 'var(--text-3)', position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                  <input
                    type="text"
                    required
                    placeholder="CPP2026"
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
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
            )}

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
              <UserPlus style={{ width: 15, height: 15 }} />
              <span>{loading ? 'Создание аккаунта...' : 'Зарегистрироваться'}</span>
            </button>
          </form>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, textAlign: 'center', fontSize: 12, color: 'var(--text-2)' }}>
            Уже есть аккаунт?{' '}
            <Link href="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>
              Войти в систему
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
