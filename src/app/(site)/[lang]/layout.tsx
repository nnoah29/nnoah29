import { ReactNode } from 'react';
import { isSupportedLang } from '@/lib/i18n';
import { LangSync } from '@/components/LangSync';

export function generateStaticParams() {
  return [{ lang: 'en' }, { lang: 'fr' }];
}

export default async function LangLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;

  if (!isSupportedLang(lang)) {
    return <LangSync lang={lang} />;
  }

  return (
    <>
      <LangSync lang={lang} />
      {children}
    </>
  );
}
