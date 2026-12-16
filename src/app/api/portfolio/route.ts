import { NextResponse } from 'next/server';
import { NO_STORE_HEADERS, PORTFOLIO_CACHE_HEADERS } from '@/lib/backend/edgeCache';
import { getPortfolioProjects } from '@/lib/backend/githubService';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const refresh = searchParams.get('refresh');
  const useCache = !refresh || refresh === '0' || refresh === 'false';

  try {
    const data = await getPortfolioProjects(useCache);
    return NextResponse.json(data, {
      status: 200,
      headers: useCache ? PORTFOLIO_CACHE_HEADERS : NO_STORE_HEADERS,
    });
  } catch (error) {
    console.error('Portfolio error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500, headers: NO_STORE_HEADERS });
  }
}
