import Link from 'next/link';
import { Braces } from 'lucide-react';
import type { ReactNode } from 'react';
import s from '@/app/auth.module.css';

export function AuthCard({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return <div className={s.screen}>
    <div className={s.box}>
      <div className={s.brand}><Braces size={22} aria-hidden /> Ilmhona</div>
      <section className={s.card} aria-labelledby="auth-heading">
        <header className={s.head}><h1 id="auth-heading">{title}</h1>{intro && <p>{intro}</p>}</header>
        {children}
      </section>
      <Link className={s.privacy} href="/privacy">Конфиденциальность</Link>
    </div>
  </div>;
}

export function GoogleButton() {
  return <a className={s.google} href="/api/auth/google/start">
    <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5h6.6c3.9-3.6 6.1-8.8 6.1-14.9Z"/>
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.6l-6.6-5a12.3 12.3 0 0 1-18.2-6.5H5.9v5.2A20 20 0 0 0 24 44Z"/>
      <path fill="#FBBC05" d="M12.7 27.9a12 12 0 0 1 0-7.8v-5.2H5.9a20 20 0 0 0 0 18.2l6.8-5.2Z"/>
      <path fill="#EA4335" d="M24 12c3 0 5.6 1 7.7 3l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.9 14.9l6.8 5.2A12 12 0 0 1 24 12Z"/>
    </svg>
    Продолжить с Google
  </a>;
}
