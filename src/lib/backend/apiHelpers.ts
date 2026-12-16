import { NextResponse } from 'next/server';
import { getVerifiedAdminSession } from '@/lib/admin/authServer';
import type { AdminSessionPayload } from '@/lib/admin/authCore';
import { LinkedInUpstreamError, LinkedInValidationError } from './linkedinPost';
import { PayloadValidationError } from './validation';

export async function requireAdminApiSession(): Promise<
  { ok: true; session: AdminSessionPayload } | { ok: false; response: NextResponse }
> {
  const session = await getVerifiedAdminSession();
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ detail: 'Non autorisé' }, { status: 401 }),
    };
  }
  return { ok: true, session };
}

export async function parseJsonBody(
  req: Request
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  try {
    const parsed = (await req.json()) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        response: NextResponse.json({ detail: 'Corps JSON invalide' }, { status: 400 }),
      };
    }
    return { ok: true, body: parsed as Record<string, unknown> };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ detail: 'Corps JSON invalide' }, { status: 400 }),
    };
  }
}

export function handleBackendApiError(err: unknown): NextResponse {
  if (err instanceof PayloadValidationError || err instanceof LinkedInValidationError) {
    return NextResponse.json({ detail: err.message }, { status: 422 });
  }
  if (err instanceof LinkedInUpstreamError) {
    return NextResponse.json({ detail: err.message }, { status: 502 });
  }
  console.error('Backend API error:', err);
  return NextResponse.json(
    { detail: err instanceof Error ? err.message : 'Erreur interne du serveur' },
    { status: 500 }
  );
}
