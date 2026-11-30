'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authHref } from '@/lib/auth-return';
import s from '../auth.module.css';

export default function AccountPage() {
  const [user, setUser] = useState<{ name: string; login: string | null; role: string } | null | undefined>(undefined);
  const [currentPassword, setCurrent] = useState('');
  const [newPassword, setNew] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [busy, setBusy] = useState(false);
  const minimum = user?.role === 'TEACHER' ? 12 : 8;
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/auth/me', { cache: 'no-store', signal: controller.signal }).then(async res => {
      if (!res.ok) throw new Error('Не удалось загрузить аккаунт');
      setUser((await res.json()).user ?? null);
    }).catch(() => { if (!controller.signal.aborted) { setError('Не удалось проверить вход'); setUser(null); } });
    return () => controller.abort();
  }, []);
  async function change(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(''); setSuccess(false);
    if (newPassword !== confirmation) { setError('Пароли не совпадают'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/auth/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ currentPassword, newPassword }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось изменить пароль');
      setCurrent(''); setNew(''); setConfirmation(''); setSuccess(true);
    } catch (error) { setError(error instanceof Error ? error.message : 'Ошибка сохранения'); }
    finally { setBusy(false); }
  }
  return <div className={s.screen}><div className={s.box}><div className={'card ' + s.card}>
    <div className={s.head}><h1>Аккаунт</h1><p>{user?.name}</p></div>
    {error && <p role="alert" className="alert alert-danger">{error}</p>}
    {user === undefined ? <p>Загрузка…</p> : !user ? <Link className="btn btn-primary" href={authHref('login', '/account')}>Войти</Link> : <>
      <p>Ваш логин: <strong>{user.login ?? 'Уточните логин у преподавателя'}</strong></p>
      <form className={s.form} onSubmit={change}>
        <h2 className="h2">Изменить пароль</h2>
        <div className="field"><label htmlFor="current">Текущий пароль</label><input id="current" className="input" type="password" autoComplete="current-password" required value={currentPassword} onChange={e => setCurrent(e.target.value)} /></div>
        <div className="field"><label htmlFor="new">Новый пароль</label><input id="new" className="input" type="password" autoComplete="new-password" required minLength={minimum} maxLength={72} value={newPassword} onChange={e => setNew(e.target.value)} /></div>
        <div className="field"><label htmlFor="confirm">Повторите пароль</label><input id="confirm" className="input" type="password" autoComplete="new-password" required minLength={minimum} maxLength={72} value={confirmation} onChange={e => setConfirmation(e.target.value)} /></div>
        <button className="btn btn-primary btn-block" disabled={busy} type="submit">{busy ? 'Сохраняем…' : 'Изменить пароль'}</button>
        {success && <p role="status" className="alert alert-success">Пароль изменён. Другие сеансы завершены.</p>}
      </form>
      <Link className="card-link" href={user.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard'}>Вернуться в кабинет</Link>
    </>}
  </div></div></div>;
}
