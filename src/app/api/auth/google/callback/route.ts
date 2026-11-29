import { demoEmailAllowed } from '@/lib/auth-demo';
import { NextResponse } from 'next/server';
import { createSession } from '@/lib/auth';
import { googleEnabled, googleIdentity, saveGoogleGrant, takeGoogleFlow } from '@/lib/auth-google';
import { appOrigin } from '@/lib/auth-security';
import { db } from '@/lib/db';

export async function GET(request: Request) {
  const origin = appOrigin(request);
  const failed = new URL('/login?google=failed', origin);
  try {
    if (!googleEnabled()) return NextResponse.redirect(failed);
    const query = new URL(request.url).searchParams;
    const code = query.get('code');
    const flow = await takeGoogleFlow();
    if (!code || code.length > 4096 || query.get('state') !== flow.state) return NextResponse.redirect(failed);
    const identity = await googleIdentity(request, code, flow);
    const user = await db.user.findUnique({ where: { googleSubject: identity.subject } });
    if (user && !demoEmailAllowed(user.email)) return NextResponse.redirect(failed);
    if (user) {
      await createSession(user);
      const path = user.profilePending ? '/account?setup=1' : user.role === 'TEACHER' ? '/teacher/dashboard' : '/student/dashboard';
      return NextResponse.redirect(new URL(path, origin));
    }
    await saveGoogleGrant(identity);
    return NextResponse.redirect(new URL('/google-account', origin));
  } catch {
    return NextResponse.redirect(failed);
  }
}
