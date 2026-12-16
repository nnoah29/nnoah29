import { NextResponse } from 'next/server';
import { CACHEABLE_HEADERS, NO_STORE_HEADERS } from '@/lib/backend/edgeCache';
import { getPublicTestimonials } from '@/lib/backend/publicData';

export async function GET() {
  const { testimonials, ok } = await getPublicTestimonials();
  return NextResponse.json(
    { testimonials, total: testimonials.length },
    { status: 200, headers: ok ? CACHEABLE_HEADERS : NO_STORE_HEADERS }
  );
}
