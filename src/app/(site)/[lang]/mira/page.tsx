import type { Metadata } from 'next';
import { isSupportedLang } from '@/lib/i18n';
import { MIRA_EN, MIRA_FR } from '@/lib/mira-content';
import { MiraHome } from '@/components/mira/MiraHome';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const content = lang === 'fr' ? MIRA_FR : MIRA_EN;
  return {
    title: content.meta.home,
    description: content.meta.description,
  };
}

export default async function MiraHomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const resolved = isSupportedLang(lang) ? lang : 'en';

  return <MiraHome lang={resolved} />;
}
