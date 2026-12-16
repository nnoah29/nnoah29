const POST_ID_PATTERN = /(?:activity|ugcPost|share)[:-](\d+)/;
const LD_JSON_PATTERN = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
const OG_IMAGE_PATTERN = /<meta[^>]*property="og:image"[^>]*content="([^"]*)"/i;

const MAX_REDIRECTS = 3;
const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0 Safari/537.36',
  'Accept-Language': 'fr-FR,fr;q=0.9',
};

export class LinkedInValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LinkedInValidationError';
  }
}

export class LinkedInUpstreamError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LinkedInUpstreamError';
  }
}

export function validatePostUrl(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new LinkedInValidationError('Le lien doit être une URL https LinkedIn');
  }

  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) {
    throw new LinkedInValidationError('Le lien doit être une URL https LinkedIn');
  }
  if (host !== 'linkedin.com' && !host.endsWith('.linkedin.com')) {
    throw new LinkedInValidationError('Le lien doit pointer vers linkedin.com');
  }
  return trimmed;
}

export function extractPostId(url: string): string {
  const match = POST_ID_PATTERN.exec(url || '');
  if (!match) {
    throw new LinkedInValidationError('Identifiant de post introuvable dans le lien');
  }
  return match[1];
}

function unescapeHtmlAttr(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function findArticle(node: unknown): Record<string, unknown> | null {
  if (node && typeof node === 'object' && !Array.isArray(node)) {
    const obj = node as Record<string, unknown>;
    if ('articleBody' in obj) {
      return obj;
    }
    for (const child of Object.values(obj)) {
      const found = findArticle(child);
      if (found) return found;
    }
    return null;
  }
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findArticle(child);
      if (found) return found;
    }
  }
  return null;
}

export function parsePostHtml(html: string): {
  text: string;
  created_at: string;
  image_url: string | null;
} {
  let article: Record<string, unknown> = {};
  for (const match of html.matchAll(LD_JSON_PATTERN)) {
    const rawJson = match[1];
    try {
      const parsed = JSON.parse(rawJson) as unknown;
      const found = findArticle(parsed);
      if (found) {
        article = found;
        break;
      }
    } catch {
      continue;
    }
  }

  const ogMatch = OG_IMAGE_PATTERN.exec(html);
  const rawImg = ogMatch ? unescapeHtmlAttr(ogMatch[1]) : '';
  const imageUrl =
    rawImg.startsWith('http://') || rawImg.startsWith('https://') ? rawImg : null;

  return {
    text: String(article.articleBody || '').trim(),
    created_at: String(article.datePublished || ''),
    image_url: imageUrl,
  };
}

export async function downloadLinkedInPage(url: string): Promise<string> {
  let current = validatePostUrl(url);

  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    let response: Response;
    try {
      response = await fetch(current, {
        headers: BROWSER_HEADERS,
        redirect: 'manual',
        cache: 'no-store',
      });
    } catch (error) {
      throw new LinkedInUpstreamError(
        error instanceof Error ? error.message : 'LinkedIn est injoignable'
      );
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        throw new LinkedInValidationError(`LinkedIn a répondu ${response.status}`);
      }
      current = validatePostUrl(new URL(location, current).toString());
      continue;
    }

    if (response.status !== 200) {
      throw new LinkedInValidationError(`LinkedIn a répondu ${response.status}`);
    }

    return response.text();
  }

  throw new LinkedInValidationError('Trop de redirections');
}

export async function fetchLinkedInPostPreview(url: string): Promise<{
  id: string;
  url: string;
  text: string;
  created_at: string;
  image_url: string | null;
}> {
  const cleanUrl = validatePostUrl(url);
  const postId = extractPostId(cleanUrl);
  const html = await downloadLinkedInPage(cleanUrl);
  const parsed = parsePostHtml(html);
  return {
    id: postId,
    url: cleanUrl,
    ...parsed,
  };
}
