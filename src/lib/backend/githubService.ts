import type { PortfolioResponse, Project } from '@/lib/portfolio';

interface PinnedRepoNode {
  name: string;
  description: string | null;
  url: string;
  homepageUrl: string | null;
  stargazerCount: number;
  owner: { login: string };
  primaryLanguage: { name: string } | null;
  repositoryTopics: { nodes: Array<{ topic: { name: string } }> };
}

interface RestRepoItem {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  stargazers_count: number;
  owner: { login: string };
  language: string | null;
  topics?: string[];
  fork: boolean;
  pushed_at: string;
}

const GITHUB_API_BASE = 'https://api.github.com';
const DEFAULT_USERNAME = 'nnoah29';

let memoryCache: { projects: Project[]; expiresAtMs: number } | null = null;

function getGitHubHeaders(token: string): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'Portfolio-Backend',
  };
  if (token) {
    headers.Authorization = `token ${token}`;
  }
  return headers;
}

async function fetchPinnedReposGraphQL(
  username: string,
  token: string
): Promise<PinnedRepoNode[]> {
  const query = `
    query($login: String!) {
      user(login: $login) {
        pinnedItems(first: 6, types: REPOSITORY) {
          nodes {
            ... on Repository {
              name
              description
              url
              homepageUrl
              stargazerCount
              owner { login }
              primaryLanguage { name }
              repositoryTopics(first: 1) { nodes { topic { name } } }
            }
          }
        }
      }
    }
  `;

  const res = await fetch(`${GITHUB_API_BASE}/graphql`, {
    method: 'POST',
    headers: {
      ...getGitHubHeaders(token),
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query, variables: { login: username } }),
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL error: ${res.status}`);
  }

  const payload = (await res.json()) as {
    errors?: unknown[];
    data?: { user?: { pinnedItems?: { nodes?: PinnedRepoNode[] } } };
  };

  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${JSON.stringify(payload.errors)}`);
  }

  return payload.data?.user?.pinnedItems?.nodes ?? [];
}

async function fetchFallbackPublicRepos(
  username: string,
  token: string
): Promise<PinnedRepoNode[]> {
  const res = await fetch(
    `${GITHUB_API_BASE}/users/${encodeURIComponent(username)}/repos?per_page=100&sort=pushed&type=owner`,
    {
      headers: getGitHubHeaders(token),
      next: { revalidate: 3600 },
    }
  );
  if (!res.ok) {
    throw new Error(`GitHub REST error: ${res.status}`);
  }

  const repos = (await res.json()) as RestRepoItem[];
  return repos
    .filter((r) => !r.fork && r.name.toLowerCase() !== username.toLowerCase())
    .sort((a, b) => b.stargazers_count - a.stargazers_count || b.pushed_at.localeCompare(a.pushed_at))
    .slice(0, 6)
    .map((r) => ({
      name: r.name,
      description: r.description,
      url: r.html_url,
      homepageUrl: r.homepage || null,
      stargazerCount: r.stargazers_count,
      owner: { login: r.owner?.login || username },
      primaryLanguage: r.language ? { name: r.language } : null,
      repositoryTopics: {
        nodes: r.topics?.[0] ? [{ topic: { name: r.topics[0] } }] : [],
      },
    }));
}

async function getBrandingImage(
  owner: string,
  repo: string,
  token: string
): Promise<string | null> {
  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/branding/preview.png`;
  try {
    const res = await fetch(url, {
      headers: getGitHubHeaders(token),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { content?: string };
    const content = (data.content ?? '').replace(/\n/g, '');
    return content ? `data:image/png;base64,${content}` : null;
  } catch {
    return null;
  }
}

export function getSocialPreviewUrl(owner: string, repo: string): string {
  return `https://opengraph.githubassets.com/1/${owner}/${repo}`;
}

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : 'Development';
}

export async function getPortfolioProjects(useCache = true): Promise<PortfolioResponse> {
  const username = (process.env.GITHUB_USERNAME || DEFAULT_USERNAME).trim();
  const token = (process.env.GITHUB_TOKEN || '').trim();
  const maxProjects = Math.max(1, Number(process.env.MAX_PROJECTS || '11') || 11);
  const ttlSeconds = Math.max(0, Number(process.env.CACHE_TTL_SECONDS || '3600') || 3600);

  if (useCache && memoryCache && memoryCache.expiresAtMs > Date.now()) {
    return {
      projects: memoryCache.projects,
      total: memoryCache.projects.length,
      cached: true,
    };
  }

  const repos = token
    ? await fetchPinnedReposGraphQL(username, token)
    : await fetchFallbackPublicRepos(username, token);

  const selected = repos.slice(0, maxProjects);

  const projects = await Promise.all(
    selected.map(async (repo): Promise<Project> => {
      const owner = repo.owner.login;
      const repoName = repo.name;
      const imageBase64 = await getBrandingImage(owner, repoName, token);
      const imageUrl = imageBase64 ? null : getSocialPreviewUrl(owner, repoName);

      const lang = repo.primaryLanguage?.name;
      const technologies = lang ? [lang] : [];
      const rawTopic = repo.repositoryTopics?.nodes?.[0]?.topic?.name;
      const category = capitalize(rawTopic || 'Development');

      return {
        name: repoName,
        description: repo.description,
        url: repo.url,
        homepage: repo.homepageUrl || null,
        image_url: imageUrl,
        image_base64: imageBase64,
        technologies,
        stars: repo.stargazerCount ?? 0,
        category,
      };
    })
  );

  memoryCache = {
    projects,
    expiresAtMs: Date.now() + ttlSeconds * 1000,
  };

  return {
    projects,
    total: projects.length,
    cached: false,
  };
}
