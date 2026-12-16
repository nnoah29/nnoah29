import { NextResponse } from 'next/server';
import { NO_STORE_HEADERS } from '@/lib/backend/edgeCache';
import { getPortfolioProjects } from '@/lib/backend/githubService';

export async function GET() {
  try {
    const data = await getPortfolioProjects(false);
    return NextResponse.json(data, { status: 200, headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error('Portfolio refresh error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
