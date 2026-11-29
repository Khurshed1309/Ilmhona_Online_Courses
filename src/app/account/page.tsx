import { redirect } from 'next/navigation';
import Link from 'next/link';
import { AuthCard } from '@/components/AuthCard';
import { readSession } from '@/lib/auth';
import { emailEnabled } from '@/lib/auth-mail';
import { db } from '@/lib/db';
import AccountForm from './AccountForm';

export default async function AccountPage() {
  const session = await readSession();
  const user = session && await db.user.findUnique({ where: session, select: {
    email: true, name: true, role: true, emailVerifiedAt: true, profilePending: true, googleSubject: true,
  } });
  if (!user) redirect('/login');
  return <AuthCard title={user.profilePending ? 'Настроить профиль' : 'Профиль и безопасность'} intro={user.email}>
    <AccountForm email={user.email} name={user.name} verified={Boolean(user.emailVerifiedAt)}
      pending={user.profilePending} administrator={user.role === 'ADMIN'} mail={emailEnabled()} linked={Boolean(user.googleSubject)} />
    <p className="mt-4"><Link href={user.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard'}>Открыть кабинет</Link></p>
  </AuthCard>;
}
