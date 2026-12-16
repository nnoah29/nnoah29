import { signInWithPopup, signOut } from 'firebase/auth';
import { auth, googleProvider } from './firebase';

export type AdminLoginResult =
  | { ok: true; email: string; uid: string }
  | { ok: false; error: string };

export async function signInWithAuthorizedGoogle(): Promise<AdminLoginResult> {
  if (!auth || !googleProvider) {
    return {
      ok: false,
      error: 'Service Firebase indisponible dans ce navigateur.',
    };
  }

  try {
    const credential = await signInWithPopup(auth, googleProvider);
    const idToken = await credential.user.getIdToken(true);

    const res = await fetch('/api/admin/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      authenticated?: boolean;
      email?: string;
      uid?: string;
      error?: string;
    };

    if (!res.ok || !data.authenticated || !data.email || !data.uid) {
      await signOut(auth).catch(() => undefined);
      return {
        ok: false,
        error: data.error || "Accès refusé : votre compte n'est pas autorisé.",
      };
    }

    return { ok: true, email: data.email, uid: data.uid };
  } catch (err: unknown) {
    await signOut(auth).catch(() => undefined);
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Échec de la connexion Google. Veuillez réessayer.',
    };
  }
}

export async function signOutAdminSession(): Promise<void> {
  if (auth) {
    await signOut(auth).catch(() => undefined);
  }
  await fetch('/api/admin/session', { method: 'DELETE' }).catch(() => undefined);
}
