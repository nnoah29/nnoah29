import crypto from 'node:crypto';

export const ADMIN_SESSION_COOKIE = 'nnoah_admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 jours

export interface AdminSessionPayload {
  email: string;
  uid: string;
  iat: number;
  exp: number;
}

export interface VerifiedFirebaseUser {
  uid: string;
  email: string;
}

export class AuthVerificationError extends Error {
  status: number;

  constructor(message: string, status = 401) {
    super(message);
    this.name = 'AuthVerificationError';
    this.status = status;
  }
}

function encodeBase64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64url');
}

function decodeBase64Url(input: string): Buffer {
  return Buffer.from(input, 'base64url');
}

export function parseAllowedAdminEmails(raw: string | undefined): string[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter((entry) => entry.length > 0 && entry.includes('@'));
}

export function isAllowedAdminEmail(
  email: string | null | undefined,
  allowedRaw: string | undefined
): boolean {
  if (!email) return false;
  const allowed = parseAllowedAdminEmails(allowedRaw);
  if (allowed.length === 0) return false;
  return allowed.includes(email.trim().toLowerCase());
}

export function signSessionToken(
  subject: { email: string; uid: string },
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  ttlSeconds = SESSION_TTL_SECONDS
): string {
  if (!secret || secret.length < 16) {
    throw new AuthVerificationError('ADMIN_SESSION_SECRET invalide ou manquant.', 500);
  }
  const payload: AdminSessionPayload = {
    email: subject.email.trim().toLowerCase(),
    uid: subject.uid,
    iat: nowSeconds,
    exp: nowSeconds + ttlSeconds,
  };
  const bodyB64 = encodeBase64Url(JSON.stringify(payload));
  const sig = crypto.createHmac('sha256', secret).update(bodyB64).digest();
  return `${bodyB64}.${encodeBase64Url(sig)}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  secret: string | undefined,
  allowedRaw: string | undefined,
  nowSeconds = Math.floor(Date.now() / 1000)
): AdminSessionPayload | null {
  if (!token || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [bodyB64, sigB64] = parts;
  if (!bodyB64 || !sigB64) return null;

  const expectedSig = crypto.createHmac('sha256', secret).update(bodyB64).digest();
  let actualSig: Buffer;
  try {
    actualSig = decodeBase64Url(sigB64);
  } catch {
    return null;
  }

  if (actualSig.length !== expectedSig.length) return null;
  if (!crypto.timingSafeEqual(actualSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(decodeBase64Url(bodyB64).toString('utf8')) as Partial<AdminSessionPayload>;
    if (
      typeof parsed.email !== 'string' ||
      typeof parsed.uid !== 'string' ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (!parsed.uid.trim() || parsed.exp <= nowSeconds || parsed.iat > nowSeconds + 60) {
      return null;
    }
    if (!isAllowedAdminEmail(parsed.email, allowedRaw)) {
      return null;
    }
    return {
      email: parsed.email.trim().toLowerCase(),
      uid: parsed.uid,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function verifyJwtWithCerts(
  idToken: string,
  certs: Record<string, string>,
  projectId: string,
  nowSeconds = Math.floor(Date.now() / 1000)
): VerifiedFirebaseUser {
  const parts = idToken.split('.');
  if (parts.length !== 3) {
    throw new AuthVerificationError('Jeton Firebase mal formé.', 401);
  }

  const [headerB64, payloadB64, sigB64] = parts;
  let header: { alg?: unknown; kid?: unknown };
  let payload: Record<string, unknown>;
  try {
    header = JSON.parse(decodeBase64Url(headerB64).toString('utf8')) as {
      alg?: unknown;
      kid?: unknown;
    };
    payload = JSON.parse(decodeBase64Url(payloadB64).toString('utf8')) as Record<string, unknown>;
  } catch {
    throw new AuthVerificationError('Impossible de décoder le jeton Firebase.', 401);
  }

  if (header.alg !== 'RS256' || typeof header.kid !== 'string' || !header.kid) {
    throw new AuthVerificationError('En-tête JWT Firebase invalide.', 401);
  }

  const certPem = certs[header.kid];
  if (!certPem) {
    throw new AuthVerificationError('CERT_NOT_FOUND', 401);
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  const signatureOk = verifier.verify(certPem, decodeBase64Url(sigB64));
  if (!signatureOk) {
    throw new AuthVerificationError('Signature du jeton Firebase invalide.', 401);
  }

  const expectedIssuer = `https://securetoken.google.com/${projectId}`;
  if (payload.aud !== projectId || payload.iss !== expectedIssuer) {
    throw new AuthVerificationError('Émetteur ou audience Firebase invalide.', 401);
  }

  if (typeof payload.sub !== 'string' || payload.sub.length === 0 || payload.sub.length > 128) {
    throw new AuthVerificationError('Identifiant utilisateur Firebase invalide.', 401);
  }

  if (
    typeof payload.exp !== 'number' ||
    payload.exp <= nowSeconds ||
    typeof payload.iat !== 'number' ||
    payload.iat > nowSeconds + 300 ||
    typeof payload.auth_time !== 'number' ||
    payload.auth_time > nowSeconds + 300
  ) {
    throw new AuthVerificationError('Jeton Firebase expiré ou horodatage invalide.', 401);
  }

  if (payload.email_verified !== true || typeof payload.email !== 'string' || !payload.email.trim()) {
    throw new AuthVerificationError('Adresse e-mail Google non vérifiée.', 403);
  }

  return {
    uid: payload.sub,
    email: payload.email.trim().toLowerCase(),
  };
}
