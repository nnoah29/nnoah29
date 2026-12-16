import { NextResponse } from 'next/server';
import {
  ADMIN_SESSION_COOKIE,
  AuthVerificationError,
  SESSION_TTL_SECONDS,
} from '@/lib/admin/authCore';
import {
  createAdminSessionFromIdToken,
  getVerifiedAdminSession,
} from '@/lib/admin/authServer';

function shouldUseSecureCookie(req: Request): boolean {
  const forwardedProto = req.headers.get('x-forwarded-proto');
  if (forwardedProto) {
    return forwardedProto.split(',')[0].trim() === 'https';
  }
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return false;
  }
}

export async function GET() {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({
    authenticated: true,
    email: session.email,
    uid: session.uid,
  });
}

export async function POST(req: Request) {
  let body: { idToken?: unknown };
  try {
    body = (await req.json()) as { idToken?: unknown };
  } catch {
    return NextResponse.json({ error: 'Corps JSON invalide.' }, { status: 400 });
  }

  const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
  if (!idToken) {
    return NextResponse.json({ error: 'Jeton Google manquant.' }, { status: 400 });
  }

  try {
    const { user, sessionToken } = await createAdminSessionFromIdToken(idToken);
    const res = NextResponse.json({
      authenticated: true,
      email: user.email,
      uid: user.uid,
    });
    res.cookies.set(ADMIN_SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: shouldUseSecureCookie(req),
      path: '/',
      maxAge: SESSION_TTL_SECONDS,
    });
    return res;
  } catch (err) {
    if (err instanceof AuthVerificationError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error('Admin session verification error:', err);
    return NextResponse.json(
      { error: 'Erreur interne lors de la vérification du compte Google.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const res = NextResponse.json({ authenticated: false });
  res.cookies.set(ADMIN_SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: shouldUseSecureCookie(req),
    path: '/',
    maxAge: 0,
  });
  return res;
}
