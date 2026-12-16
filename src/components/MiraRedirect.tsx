'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { savedLang } from '@/lib/i18n';

export function MiraRedirect({ subpage = '' }: { subpage?: string }) {
  const router = useRouter();

  useEffect(() => {
    router.replace(`/${savedLang()}/mira${subpage}`);
  }, [router, subpage]);

  return null;
}
