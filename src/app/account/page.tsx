'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { authHref } from '@/lib/auth-return';
import s from '../auth.module.css';

type Account = { name: string; login: string | null; role: string; bio: string | null; dailyStudyGoal: number };

export default function AccountPage() {
  const [user, setUser] = useState<Account | null | undefined>(undefined);
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [goal, setGoal] = useState(3);
  const [profileStatus, setProfileStatus] = useState<{ failed: boolean; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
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
      const profile = (await res.json()).user as Account | null;
      if (controller.signal.aborted) return;
      setUser(profile ?? null);
      if (profile) {
        setName(profile.name);
        setBio(profile.bio ?? '');
        setGoal(profile.dailyStudyGoal);
      }
    }).catch(() => { if (!controller.signal.aborted) { setError('Не удалось проверить вход'); setUser(null); } });
    return () => controller.abort();
  }, []);
  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || savingProfile) return;
    setSavingProfile(true);
    setProfileStatus(null);
    try {
      const response = await fetch('/api/account/profile', {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, bio, dailyStudyGoal: user.role === 'STUDENT' ? goal : undefined }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Не удалось сохранить профиль.');
      setUser({ ...user, ...data.user });
      setName(data.user.name);
      setBio(data.user.bio ?? '');
      setGoal(data.user.dailyStudyGoal);
      setProfileStatus({ failed: false, text: 'Профиль сохранён.' });
    } catch (error) {
      setProfileStatus({ failed: true, text: error instanceof Error ? error.message : 'Не удалось сохранить профиль.' });
    } finally {
      setSavingProfile(false);
    }
  }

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
      <form className={s.form} id="profile" onSubmit={saveProfile}>
        <h2 className="h2">Профиль</h2>
        <div className="field"><label htmlFor="profile-name">Имя</label><input id="profile-name" className="input" autoComplete="name" value={name} onChange={event => setName(event.target.value)} required maxLength={100} /></div>
        <div className="field"><label htmlFor="profile-bio">О себе</label><textarea id="profile-bio" className="input" rows={3} value={bio} onChange={event => setBio(event.target.value)} maxLength={300} /></div>
        {user.role === 'STUDENT' && <div className="field"><label htmlFor="profile-goal">Шагов в день</label><input id="profile-goal" className="input" type="number" min={1} max={20} required value={goal || ''} onChange={event => setGoal(event.target.valueAsNumber)} /></div>}
        <button className="btn btn-primary" disabled={savingProfile} type="submit">{savingProfile ? 'Сохраняем…' : 'Сохранить профиль'}</button>
        {profileStatus && <p role={profileStatus.failed ? 'alert' : 'status'} className={`alert alert-${profileStatus.failed ? 'danger' : 'success'}`}>{profileStatus.text}</p>}
      </form>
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
