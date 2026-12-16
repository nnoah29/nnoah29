'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isSupportedLang, saveLang, savedLang } from '@/lib/i18n';

export function LangSync({ lang }: { lang: string }) {
  const router = useRouter();

  useEffect(() => {
    if (isSupportedLang(lang)) {
      saveLang(lang);
      document.documentElement.lang = lang;
    } else {
      router.replace(`/${savedLang()}`);
    }
  }, [lang, router]);

  return null;
}
