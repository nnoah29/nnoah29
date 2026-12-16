import { Project } from './portfolio';

interface GithubRepo {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  fork: boolean;
  pushed_at: string;
}

export interface PublicProject extends Project {
  pushedAt: string;
}

/** GitHub accounts whose public repos are listed on the projects page. */
const ACCOUNTS = ['nnoah29', 'Arch-Noah'];
const CACHE_KEY = 'github_repos_cache';
const CACHE_TTL_MS = 60 * 60 * 1000;

function readCache(): PublicProject[] | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const { at, repos } = JSON.parse(raw) as { at: number; repos: PublicProject[] };
    return Date.now() - at < CACHE_TTL_MS ? repos : null;
  } catch {
    return null;
  }
}

function writeCache(repos: PublicProject[]): void {
  if (typeof window === 'undefined' || repos.length === 0) return;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), repos }));
  } catch {
    // storage full or unavailable: the page works without the cache
  }
}

function toProject(r: GithubRepo): PublicProject {
  const technologies = [r.language, ...(r.topics ?? [])].filter((t): t is string => !!t);
  return {
    name: r.name,
    description: r.description,
    url: r.html_url,
    homepage: r.homepage || null,
    image_url: null,
    image_base64: null,
    technologies: [...new Set(technologies)],
    stars: r.stargazers_count,
    category: null,
    pushedAt: r.pushed_at,
  };
}

async function fetchAccount(account: string): Promise<PublicProject[]> {
  const url = `https://api.github.com/users/${account}/repos?per_page=100&sort=pushed&type=owner`;
  try {
    const res = await fetch(url);
    if (!res.ok) return [];
    const repos = (await res.json()) as GithubRepo[];
    // The profile README repo (nnoah29/nnoah29) and forks are not projects.
    return repos
      .filter((r) => !r.fork && r.name.toLowerCase() !== account.toLowerCase())
      .map(toProject);
  } catch {
    return [];
  }
}

export async function fetchPublicRepos(): Promise<PublicProject[]> {
  const cached = readCache();
  if (cached) return cached;
  const lists = await Promise.all(ACCOUNTS.map(fetchAccount));
  const sorted = lists.flat().sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));
  writeCache(sorted);
  return sorted;
}
