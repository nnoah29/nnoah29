import { NextResponse } from 'next/server';
import {
  handleBackendApiError,
  parseJsonBody,
  requireAdminApiSession,
} from '@/lib/backend/apiHelpers';
import { fetchLinkedInPostPreview } from '@/lib/backend/linkedinPost';
import { PayloadValidationError } from '@/lib/backend/validation';

export async function POST(req: Request) {
  const auth = await requireAdminApiSession();
  if (!auth.ok) return auth.response;

  const parsed = await parseJsonBody(req);
  if (!parsed.ok) return parsed.response;

  try {
    const rawUrl = parsed.body.url;
    if (typeof rawUrl !== 'string' || rawUrl.length > 500) {
      throw new PayloadValidationError('Champ url invalide');
    }
    const preview = await fetchLinkedInPostPreview(rawUrl);
    return NextResponse.json(preview);
  } catch (err) {
    return handleBackendApiError(err);
  }
}
