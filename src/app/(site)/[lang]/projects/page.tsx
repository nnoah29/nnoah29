import type { Metadata } from 'next';
import { isSupportedLang, translate } from '@/lib/i18n';
import { getPortfolioProjects } from '@/lib/backend/githubService';
import { getPublicGithubReposServer, getPublicSiteContent } from '@/lib/backend/publicData';
import { ProjectsView } from '@/components/projects/ProjectsView';

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const resolved = isSupportedLang(lang) ? lang : 'en';
  return {
    title: `${translate(resolved, 'projects.title')} — Noah TOFFA`,
  };
}

export default async function ProjectsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSupportedLang(lang)) {
    return null;
  }

  const [pinnedRes, reposRes, contentRes] = await Promise.allSettled([
    getPortfolioProjects(true),
    getPublicGithubReposServer(),
    getPublicSiteContent(3600),
  ]);

  const initialPinned =
    pinnedRes.status === 'fulfilled' && pinnedRes.value.projects.length > 0
      ? pinnedRes.value.projects
      : undefined;
  const initialPublicRepos =
    reposRes.status === 'fulfilled' && reposRes.value.length > 0
      ? reposRes.value
      : undefined;
  const overrides =
    contentRes.status === 'fulfilled' && contentRes.value.ok
      ? contentRes.value.content[lang]
      : undefined;

  return (
    <ProjectsView
      lang={lang}
      initialPinned={initialPinned}
      initialPublicRepos={initialPublicRepos}
      overrides={overrides}
    />
  );
}
