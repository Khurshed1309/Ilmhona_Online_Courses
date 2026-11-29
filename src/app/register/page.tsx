import { AuthCard, GoogleButton } from '@/components/AuthCard';
import { googleEnabled } from '@/lib/auth-google';
import RegisterForm from './RegisterForm';
import s from '../auth.module.css';

export const dynamic = 'force-dynamic';

export default function RegisterPage() {
  return <AuthCard title="Создать аккаунт" intro="Подтвердите почту, чтобы начать практику Python и C++.">
    {googleEnabled() && <div className={s.provider}><GoogleButton /><span>или зарегистрируйтесь по почте</span></div>}
    <RegisterForm />
  </AuthCard>;
}
