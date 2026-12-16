import type { LinkedInPost } from '@/components/home/Blog';
import type { Testimonial } from '@/components/home/Testimonials';
import type { PublicProject } from '@/lib/github-repos';
import type { Project } from '@/lib/portfolio';
import { getSiteAssetsStatus } from './firestoreAssets';
import { listFirestoreCollection } from './firestoreRest';
import { getPortfolioProjects } from './githubService';
import { textsByLanguage } from './siteContentCatalog';
import {
  sortPositionedRows,
  type LinkedInPostRow,
  type SiteContentRow,
  type TestimonialRow,
} from './stores';

export const PUBLIC_POST_COUNT = 3;
export const PUBLIC_TESTIMONIAL_COUNT = 12;

function toLinkedInRow(raw: Record<string, unknown>): LinkedInPostRow | null {
  if (typeof raw.id !== 'string' || typeof raw.url !== 'string' || typeof raw.text !== 'string') {
    return null;
  }
  return {
    id: raw.id,
    url: raw.url,
    text: raw.text,
    image_url: typeof raw.image_url === 'string' ? raw.image_url : null,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : '',
    position: typeof raw.position === 'number' && Number.isFinite(raw.position) ? raw.position : 0,
  };
}

function toTestimonialRow(raw: Record<string, unknown>): TestimonialRow | null {
  if (typeof raw.id !== 'string' || typeof raw.quote !== 'string' || typeof raw.author !== 'string') {
    return null;
  }
  return {
    id: raw.id,
    quote: raw.quote,
    quote_en: typeof raw.quote_en === 'string' ? raw.quote_en : null,
    author: raw.author,
    role: typeof raw.role === 'string' ? raw.role : '',
    company: typeof raw.company === 'string' ? raw.company : '',
    image_url: typeof raw.image_url === 'string' ? raw.image_url : null,
    created_at: typeof raw.created_at === 'string' ? raw.created_at : '',
    position: typeof raw.position === 'number' && Number.isFinite(raw.position) ? raw.position : 0,
  };
}

function toSiteContentRow(raw: Record<string, unknown>): SiteContentRow | null {
  const key = typeof raw.key === 'string' ? raw.key : typeof raw.id === 'string' ? raw.id : '';
  if (!key) return null;
  return {
    key,
    fr: typeof raw.fr === 'string' ? raw.fr : '',
    en: typeof raw.en === 'string' ? raw.en : '',
    updated_at: typeof raw.updated_at === 'string' ? raw.updated_at : undefined,
  };
}

export function toPublicLinkedInPost(row: LinkedInPostRow): LinkedInPost {
  return {
    id: row.id,
    url: row.url,
    text: row.text,
    created_at: row.created_at,
    created_relative: '',
    image_url: row.image_url || '',
  };
}

export function toPublicTestimonial(row: TestimonialRow): Testimonial {
  return {
    id: row.id,
    quote: row.quote,
    quote_en: row.quote_en ?? null,
    author: row.author,
    role: row.role ?? '',
    company: row.company ?? '',
    image_url: row.image_url ?? null,
  };
}

export async function getPublicLinkedInPosts(
  revalidateSeconds?: number
): Promise<{ posts: LinkedInPost[]; ok: boolean }> {
  const { rows, ok } = await listFirestoreCollection('linkedin_posts', revalidateSeconds);
  const parsed = sortPositionedRows(
    rows.map(toLinkedInRow).filter((r): r is LinkedInPostRow => r !== null)
  ).slice(0, PUBLIC_POST_COUNT);
  return { posts: parsed.map(toPublicLinkedInPost), ok };
}

export async function getPublicTestimonials(
  revalidateSeconds?: number
): Promise<{
  testimonials: Testimonial[];
  ok: boolean;
}> {
  const { rows, ok } = await listFirestoreCollection('testimonials', revalidateSeconds);
  const parsed = sortPositionedRows(
    rows.map(toTestimonialRow).filter((r): r is TestimonialRow => r !== null)
  ).slice(0, PUBLIC_TESTIMONIAL_COUNT);
  return { testimonials: parsed.map(toPublicTestimonial), ok };
}

export async function getPublicSiteContent(
  revalidateSeconds?: number
): Promise<{
  content: { fr: Record<string, string>; en: Record<string, string> };
  ok: boolean;
}> {
  const { rows, ok } = await listFirestoreCollection('site_content', revalidateSeconds);
  const parsed = rows
    .map(toSiteContentRow)
    .filter((r): r is SiteContentRow => r !== null);
  return { content: textsByLanguage(parsed), ok };
}

interface RawGithubRepo {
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

const GITHUB_ACCOUNTS = ['nnoah29', 'Arch-Noah'];

export async function getPublicGithubReposServer(): Promise<PublicProject[]> {
  const token = (process.env.GITHUB_TOKEN || '').trim();
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'Portfolio-Backend',
  };
  if (token) headers.Authorization = `token ${token}`;

  const lists = await Promise.all(
    GITHUB_ACCOUNTS.map(async (account): Promise<PublicProject[]> => {
      try {
        const res = await fetch(
          `https://api.github.com/users/${account}/repos?per_page=100&sort=pushed&type=owner`,
          { headers, next: { revalidate: 3600 } }
        );
        if (!res.ok) return [];
        const repos = (await res.json()) as RawGithubRepo[];
        return repos
          .filter((r) => !r.fork && r.name.toLowerCase() !== account.toLowerCase())
          .map((r) => {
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
          });
      } catch {
        return [];
      }
    })
  );

  return lists.flat().sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));
}

export const DEFAULT_CV_URL = '/assets/cv_noah_toffa_fr.pdf';
export const DEFAULT_PHOTO_URL = '/assets/images/about/me_nb.webp';

export async function getHomePageData(): Promise<{
  projects?: Project[];
  testimonials?: Testimonial[];
  posts?: LinkedInPost[];
  content: { fr: Record<string, string>; en: Record<string, string> };
  cvUrl: string;
  photoUrl: string;
}> {
  const [portfolioRes, testimonialsRes, postsRes, contentRes, assetsRes] =
    await Promise.allSettled([
      getPortfolioProjects(true),
      getPublicTestimonials(3600),
      getPublicLinkedInPosts(3600),
      getPublicSiteContent(3600),
      getSiteAssetsStatus(3600),
    ]);

  const assets = assetsRes.status === 'fulfilled' ? assetsRes.value : { cv: null, photo: null };

  return {
    projects:
      portfolioRes.status === 'fulfilled' && portfolioRes.value.projects.length > 0
        ? portfolioRes.value.projects
        : undefined,
    testimonials:
      testimonialsRes.status === 'fulfilled' && testimonialsRes.value.ok
        ? testimonialsRes.value.testimonials
        : undefined,
    posts:
      postsRes.status === 'fulfilled' && postsRes.value.ok
        ? postsRes.value.posts
        : undefined,
    content:
      contentRes.status === 'fulfilled' && contentRes.value.ok
        ? contentRes.value.content
        : { fr: {}, en: {} },
    cvUrl: assets.cv
      ? `/api/media/cv?v=${encodeURIComponent(assets.cv.updatedAt)}`
      : DEFAULT_CV_URL,
    photoUrl: assets.photo
      ? `/api/media/photo?v=${encodeURIComponent(assets.photo.updatedAt)}`
      : DEFAULT_PHOTO_URL,
  };
}
