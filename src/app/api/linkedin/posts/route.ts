import { NextResponse } from 'next/server';
import { CACHEABLE_HEADERS, NO_STORE_HEADERS } from '@/lib/backend/edgeCache';
import { getPublicLinkedInPosts } from '@/lib/backend/publicData';

export async function GET() {
  const { posts, ok } = await getPublicLinkedInPosts();
  return NextResponse.json(
    { posts, total: posts.length, cached: false },
    { status: 200, headers: ok ? CACHEABLE_HEADERS : NO_STORE_HEADERS }
  );
}
