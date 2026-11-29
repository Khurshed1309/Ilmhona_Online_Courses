'use client';

import { useState } from 'react';
import { AuthForm, AuthInput, CodeInput, PasswordInput, Resend, Submit, authRequest, useAuthAction, useResend } from '@/components/AuthForm';
import s from '../auth.module.css';

export default function AccountForm({ email, name, verified, pending, administrator, mail, linked }:
  { email: string; name: string; verified: boolean; pending: boolean; administrator: boolean; mail: boolean; linked: boolean }) {
  const { busy, error, run } = useAuthAction();
  const [sent, setSent] = useState(false);
  const [address, setAddress] = useState(email);
  const [password, setPassword] = useState('');
  const [saved, setSaved] = useState(false);
  const resend = useResend();
  const send = (value: string) => void run(async () => {
    await authRequest('email', { action: 'send', email: address, password: value });
    setPassword(value);
    setSent(true);
    resend.start();
  });
  if (pending) return <AuthForm error={error} action={form => void run(async () => {
    await authRequest('profile', Object.fromEntries(form));
    location.assign('/student/dashboard');
  })}>
    <AuthInput name="name" label="Как к вам обращаться?" defaultValue={name} required maxLength={100} />
    <AuthInput name="inviteCode" label="Код группы (необязательно)" maxLength={80} />
    <Submit busy={busy}>Сохранить и начать обучение</Submit>
  </AuthForm>;

  if (!verified) return !mail ? <p className={s.notice}>Подтверждение почты станет доступно после подключения отправки писем.</p>
    : sent ? <AuthForm key="verify" error={error} action={form => void run(async () => {
      await authRequest('email', { action: 'confirm', code: form.get('code') });
      location.reload();
    })}>
      <p className={s.notice}>Код отправлен на <strong>{address}</strong>.</p>
      <CodeInput />
      <Submit busy={busy}>Подтвердить адрес</Submit>
      <Resend retry={() => send(password)} busy={busy} seconds={resend.seconds} />
      <button type="button" className={s.textButton} onClick={() => { setSent(false); setPassword(''); }}>Изменить адрес</button>
    </AuthForm> : <AuthForm key="send" error={error} action={form => send(String(form.get('password')))}>
      <p>Подтвердите почту, чтобы восстанавливать доступ. Если в старом адресе ошибка, исправьте её здесь.</p>
      <AuthInput name="email" label="Электронная почта" type="email" value={address} onChange={event => setAddress(event.target.value)} required />
      <PasswordInput label="Текущий пароль" />
      <Submit busy={busy}>Отправить код</Submit>
    </AuthForm>;

  return <>
    <p className={s.notice}>Почта подтверждена.{linked && ' Вход через Google привязан.'}</p>
    {administrator && <details className="mt-4">
      <summary>Одобрить преподавателя</summary>
      <AuthForm error={error} action={form => void run(async () => {
        await authRequest('teacher-approval', Object.fromEntries(form));
        setSaved(true);
      })}>
        {saved && <p role="status">Роль преподавателя назначена.</p>}
        <AuthInput name="email" label="Подтверждённая почта преподавателя" type="email" required />
        <PasswordInput label="Ваш текущий пароль" />
        <Submit busy={busy}>Назначить преподавателем</Submit>
      </AuthForm>
    </details>}
  </>;
}
