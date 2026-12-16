import { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { isSupportedLang } from '@/lib/i18n';
import { MIRA_EN, MIRA_FR } from '@/lib/mira-content';
import { MiraShell } from '@/components/mira/MiraShell';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const content = lang === 'fr' ? MIRA_FR : MIRA_EN;
  return {
    description: content.meta.description,
  };
}

export default async function MiraLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSupportedLang(lang)) {
    redirect('/en/mira');
  }

  return <MiraShell lang={lang}>{children}</MiraShell>;
}
