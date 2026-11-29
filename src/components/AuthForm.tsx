'use client';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import s from '@/app/auth.module.css';

export async function authRequest(path: string, body: Record<string, unknown>) {
  const response = await fetch('/api/auth/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'Сервис временно недоступен. Повторите позже.');
  return data;
}

export function useAuthAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action: () => Promise<void>) {
    setError('');
    setBusy(true);
    try { await action(); }
    catch (error) {
      setError(error instanceof Error && !['TypeError', 'TimeoutError', 'AbortError'].includes(error.name)
        ? error.message : 'Проверьте подключение и повторите попытку.');
    } finally { setBusy(false); }
  }
  return { busy, error, run };
}

export function AuthForm({ action, error, children }: { action: (form: FormData) => void; error?: string; children: ReactNode }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    action(new FormData(event.currentTarget));
  }
  return <form className={s.form} onSubmit={submit}>
    {error && <p className="alert alert-danger" role="alert">{error}</p>}
    {children}
  </form>;
}

export function AuthInput({ name, label, ...props }: { name: string; label: string } & React.ComponentPropsWithoutRef<'input'>) {
  return <label className="field">{label}<input className="input" name={name} {...props} /></label>;
}

export function PasswordInput({ create = false, name = 'password', label = 'Пароль' }:
  { create?: boolean; name?: string; label?: string }) {
  const [visible, setVisible] = useState(false);
  return <div className="field">
    <label htmlFor={name}>{label}</label>
    <div className={s.password}>
      <input id={name} name={name} className="input" required type={visible ? 'text' : 'password'}
        minLength={create ? 12 : undefined} maxLength={create ? 72 : 256}
        autoComplete={create ? 'new-password' : 'current-password'} />
      <button type="button" aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
        className="icon-btn" onClick={() => setVisible(!visible)}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
    </div>
    {create && <small className="muted">Минимум 12 символов.</small>}
  </div>;
}

export function CodeInput() {
  const [value, setValue] = useState('');
  return <label className="field">Код из письма
    <input className={'input ' + s.code} name="code" inputMode="numeric" autoComplete="one-time-code"
      pattern="[0-9]{6}" placeholder="000000" value={value} required
      onChange={event => setValue(event.target.value.replace(/\D/g, '').slice(0, 6))} />
  </label>;
}

export function Submit({ children, busy }: { children: ReactNode; busy: boolean }) {
  return <button className={s.submit} type="submit" disabled={busy}>{busy ? 'Подождите…' : children}</button>;
}

export function useResend() {
  const [until, setUntil] = useState(0);
  const [seconds, setSeconds] = useState(0);
  function start(delay = 60) { setUntil(Date.now() + delay * 1000); setSeconds(delay); }
  useEffect(() => {
    if (!until) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setSeconds(left);
      if (!left) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [until]);
  return { start, seconds };
}

export function Resend({ retry, seconds, busy }: { retry: () => void; seconds: number; busy: boolean }) {
  return <button type="button" className={s.textButton} onClick={retry} disabled={busy || seconds > 0}>
    {seconds ? 'Отправить снова через ' + seconds + ' с' : 'Отправить код снова'}
  </button>;
}
