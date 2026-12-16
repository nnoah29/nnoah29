export interface Project {
  name: string;
  description: string | null;
  url: string;
  homepage: string | null;
  image_url: string | null;
  image_base64: string | null;
  technologies: string[];
  stars: number;
  category: string | null;
  /** Set for projects hosted on this site: the card links to this route instead of an external URL. */
  route?: string;
  /** Translation key used instead of `description` when set. */
  descriptionKey?: string;
}

export interface PortfolioResponse {
  projects: Project[];
  total: number;
  cached: boolean;
}

const API_URL = '/api/portfolio';
const CACHE_KEY = 'portfolio_data_cache';

export function getCachedPortfolio(): PortfolioResponse | null {
  if (typeof window === 'undefined') return null;
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return null;
    return JSON.parse(cached) as PortfolioResponse;
  } catch (e) {
    console.error('Error parsing cached data:', e);
    return null;
  }
}

function setCachedPortfolio(data: PortfolioResponse): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn('Failed to save to localStorage:', e);
  }
}

export async function fetchPortfolioWithRetry(retries = 2): Promise<PortfolioResponse> {
  let lastError: Error = new Error('An error occurred');
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(API_URL);
      if (!res.ok) {
        throw new Error(`Server returned code ${res.status}: ${res.statusText}`);
      }
      const data = (await res.json()) as PortfolioResponse;
      setCachedPortfolio(data);
      return data;
    } catch (err) {
      if (err instanceof TypeError) {
        lastError = new Error('Cannot connect to backend.');
      } else if (err instanceof Error) {
        lastError = err;
      }
    }
  }
  console.error('Portfolio service error:', lastError.message);
  throw lastError;
}
