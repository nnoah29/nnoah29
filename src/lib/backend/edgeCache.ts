export const CACHEABLE_HEADERS = {
  'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400',
};

export const PORTFOLIO_CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
};

export const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
};
