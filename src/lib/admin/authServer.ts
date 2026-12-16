import { cookies } from 'next/headers';
import firebaseConfig from './firebase-applet-config.json';
import {
  ADMIN_SESSION_COOKIE,
  AuthVerificationError,
  isAllowedAdminEmail,
  parseAllowedAdminEmails,
  signSessionToken,
  verifyJwtWithCerts,
  verifySessionToken,
  type AdminSessionPayload,
  type VerifiedFirebaseUser,
} from './authCore';

const FIREBASE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: { certs: Record<string, string>; expiresAtMs: number } | null = null;

function parseMaxAgeMs(cacheControl: string | null): number {
  if (!cacheControl) return 60 * 60 * 1000;
  const match = cacheControl.match(/max-age=(\d+)/i);
  if (!match) return 60 * 60 * 1000;
  return Math.max(60, Number(match[1])) * 1000;
}

async function fetchFirebasePublicCerts(forceRefresh = false): Promise<Record<string, string>> {
  const now = Date.now();
  if (!forceRefresh && cachedCerts && cachedCerts.expiresAtMs > now) {
    return cachedCerts.certs;
  }

  const res = await fetch(FIREBASE_CERTS_URL, { cache: 'no-store' });
  if (!res.ok) {
    throw new AuthVerificationError(
      'Impossible de contacter les certificats de sécurité Google.',
      502
    );
  }
  const certs = (await res.json()) as Record<string, string>;
  cachedCerts = {
    certs,
    expiresAtMs: now + parseMaxAgeMs(res.headers.get('cache-control')),
  };
  return certs;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseUser> {
  const certs = await fetchFirebasePublicCerts(false);
  try {
    return verifyJwtWithCerts(idToken, certs, firebaseConfig.projectId);
  } catch (err) {
    if (err instanceof AuthVerificationError && err.message === 'CERT_NOT_FOUND') {
      const freshCerts = await fetchFirebasePublicCerts(true);
      try {
        return verifyJwtWithCerts(idToken, freshCerts, firebaseConfig.projectId);
      } catch (retryErr) {
        if (retryErr instanceof AuthVerificationError && retryErr.message === 'CERT_NOT_FOUND') {
          throw new AuthVerificationError('Certificat Google introuvable pour ce jeton.', 401);
        }
        throw retryErr;
      }
    }
    throw err;
  }
}

export async function createAdminSessionFromIdToken(idToken: string): Promise<{
  user: VerifiedFirebaseUser;
  sessionToken: string;
}> {
  const allowedRaw = process.env.ADMIN_ALLOWED_EMAILS;
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (parseAllowedAdminEmails(allowedRaw).length === 0) {
    throw new AuthVerificationError(
      "Configuration serveur incomplète : ADMIN_ALLOWED_EMAILS n'est pas défini.",
      500
    );
  }
  if (!secret || secret.length < 16) {
    throw new AuthVerificationError(
      "Configuration serveur incomplète : ADMIN_SESSION_SECRET est absent ou trop court.",
      500
    );
  }

  const user = await verifyFirebaseIdToken(idToken);
  if (!isAllowedAdminEmail(user.email, allowedRaw)) {
    throw new AuthVerificationError(
      `Accès refusé : le compte ${user.email} n'est pas autorisé à accéder à cette console.`,
      403
    );
  }

  const sessionToken = signSessionToken({ email: user.email, uid: user.uid }, secret);
  return { user, sessionToken };
}

export async function getVerifiedAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifySessionToken(
    rawToken,
    process.env.ADMIN_SESSION_SECRET,
    process.env.ADMIN_ALLOWED_EMAILS
  );
}
