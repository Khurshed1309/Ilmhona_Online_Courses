import { AuthCard, GoogleButton } from '@/components/AuthCard';
import { googleEnabled } from '@/lib/auth-google';
import LoginForm from './LoginForm';
import s from '../auth.module.css';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const { google } = await searchParams;
  return <AuthCard title="Войти в Ilmhona" intro="Откройте свои уроки и продолжите практику.">
    {google && <p role="alert" className="alert alert-danger">
      {google === 'unavailable' ? 'Вход через Google пока недоступен.' : 'Не удалось завершить вход через Google. Попробуйте снова.'}
    </p>}
    {googleEnabled() && <div className={s.provider}><GoogleButton /><span>или войдите по почте</span></div>}
    <LoginForm />
  </AuthCard>;
}
