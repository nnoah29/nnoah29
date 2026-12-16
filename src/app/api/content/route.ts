import { NextResponse } from 'next/server';
import { CACHEABLE_HEADERS, NO_STORE_HEADERS } from '@/lib/backend/edgeCache';
import { getPublicSiteContent } from '@/lib/backend/publicData';

export async function GET() {
  const { content, ok } = await getPublicSiteContent();
  return NextResponse.json(content, {
    status: 200,
    headers: ok ? CACHEABLE_HEADERS : NO_STORE_HEADERS,
  });
}
