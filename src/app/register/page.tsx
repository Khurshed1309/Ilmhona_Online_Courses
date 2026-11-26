'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Mail, Key, User, Users, ShieldAlert } from 'lucide-react';
import s from '../auth.module.css';

export default function RegisterPage() {
  const router = useRouter();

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

      router.push(data.user.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard');
      router.refresh();
    } catch (err: any) {
      setError(`Ошибка: ${err.message}`);
      setLoading(false);
    }
  };

  return (
    <div className={s.screen}>
      <div className={s.box}>
        <div className={`card ${s.card}`}>
          <div className={s.head}>
            <h1>Регистрация</h1>
            <p>Практика Python и C++</p>
          </div>

          <form onSubmit={handleRegister} className={s.form}>
            {error && (
              <div className="alert alert-danger"><ShieldAlert /><span>{error}</span></div>
            )}

            <div className="field">
              <label>Я регистрируюсь как</label>
              <div className="segmented" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                <button type="button" className={role === 'STUDENT' ? 'active' : ''} onClick={() => setRole('STUDENT')}>
                  Студент
                </button>
                <button type="button" className={role === 'TEACHER' ? 'active' : ''} onClick={() => setRole('TEACHER')}>
                  Преподаватель
                </button>
              </div>
            </div>

            <div className="field">
              <label htmlFor="name">Имя и фамилия</label>
              <div className="input-icon">
                <User />
                <input id="name" className="input" type="text" required placeholder="Фаридун Рахимов"
                  value={name} onChange={(e) => setName(e.target.value)} />
              </div>
            </div>

            <div className="field">
              <label htmlFor="email">Электронная почта</label>
              <div className="input-icon">
                <Mail />
                <input id="email" className="input" type="email" required placeholder="name@example.com"
                  value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
            </div>

            <div className="field">
              <label htmlFor="password">Пароль</label>
              <div className="input-icon">
                <Key />
                <input id="password" className="input" type="password" required minLength={8} maxLength={72} autoComplete="new-password" placeholder="Не меньше 8 символов"
                  value={password} onChange={(e) => setPassword(e.target.value)} />
              </div>
            </div>

            {role === 'STUDENT' && (
              <div className="field">
                <label htmlFor="invite">Код группы (необязательно)</label>
                <div className="input-icon">
                  <Users />
                  <input id="invite" className="input num" type="text" placeholder="Код от преподавателя"
                    value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} />
                </div>
                <small className="subtle">Оставь поле пустым, чтобы заниматься самостоятельно.</small>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn btn-primary btn-lg btn-block">
              {loading ? 'Создаём аккаунт…' : 'Создать аккаунт'}
            </button>
          </form>

          <div className={s.switch}>
            Уже есть аккаунт? <Link href="/login">Войти</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
