import type { Metadata } from 'next';
import { isSupportedLang, translate } from '@/lib/i18n';
import { ProjectsView } from '@/components/projects/ProjectsView';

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

  return <ProjectsView lang={lang} />;
}
