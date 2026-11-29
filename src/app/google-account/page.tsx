import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthCard } from '@/components/AuthCard';
import { readGoogleGrant } from '@/lib/auth-google';
import { db } from '@/lib/db';
import GoogleForm from './GoogleForm';

export default async function GoogleAccount() {
  const identity = await readGoogleGrant().catch(() => null);
  if (!identity) redirect('/login?google=failed');
  const existing = await db.user.findUnique({ where: { email: identity.email }, select: { id: true } });
  return <AuthCard title={existing ? 'Привязать Google' : 'Продолжить с Google'} intro={identity.email}>
    <GoogleForm link={Boolean(existing)} needsCode={!identity.authoritative} />
    <p className="mt-4"><Link href="/login">Вернуться ко входу</Link></p>
  </AuthCard>;
}
