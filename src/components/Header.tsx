'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Lang } from '@/lib/i18n';

function isDarkBehindHeader(): boolean {
  if (typeof document === 'undefined') return false;
  const probe = document
    .elementsFromPoint(window.innerWidth * 0.1, 72)
    .filter((el) => !el.closest('[data-scope="header"], .preloader'));
  for (const el of probe) {
    for (let node: Element | null = el; node; node = node.parentElement) {
      const m = getComputedStyle(node).backgroundColor.match(/[\d.]+/g);
      if (!m || (m.length > 3 && +m[3] < 0.5)) continue;
      const [r, g, b] = m.map(Number);
      return 0.299 * r + 0.587 * g + 0.114 * b < 128;
    }
  }
  return false;
}

export function Header({ lang }: { lang: Lang }) {
  const [onDark, setOnDark] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const updateContrast = () => {
      setOnDark(isDarkBehindHeader());
    };
    updateContrast();
    window.addEventListener('scroll', updateContrast, { passive: true });
    return () => window.removeEventListener('scroll', updateContrast);
  }, [pathname]);

  const switchLanguage = (targetLang: Lang) => {
    const currentPath = pathname || `/${lang}`;
    const nextPath = currentPath.replace(/^\/(en|fr)(?=[/?#]|$)/, `/${targetLang}`);
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const hash = typeof window !== 'undefined' ? window.location.hash : '';
    router.push(`${nextPath}${search}${hash}`);
  };

  return (
    <div data-scope="header">
      <header className={`main-header${onDark ? ' on-dark' : ''}`}>
        <div className="header-upper">
          <div className="container">
            <div className="header-inner">
              <div className="row align-items-center">
                <div className="col-xl-2 col-lg-2 col-md-6 col-6 col-sm-3">
                  <div className="logo-area">
                    <div className="logo">
                      <Link href={`/${lang}`} aria-label="Noah TOFFA">
                        <img src="/assets/images/logo.webp" alt="logo" width={60} height={24} />
                      </Link>
                    </div>
                  </div>
                </div>
                <div className="col-xl-10 col-lg-10 col-md-6 col-6 col-sm-9 d-flex justify-content-end align-items-center">
                  <div className="main-menu mr-3"></div>
                  <div className="lang-switcher">
                    <button
                      type="button"
                      className={`btn btn-sm btn-outline-light${lang === 'fr' ? ' active' : ''}`}
                      onClick={() => switchLanguage('fr')}
                      aria-pressed={lang === 'fr'}
                    >
                      FR
                    </button>
                    <span className="lang-sep mx-1">|</span>
                    <button
                      type="button"
                      className={`btn btn-sm btn-outline-light${lang === 'en' ? ' active' : ''}`}
                      onClick={() => switchLanguage('en')}
                      aria-pressed={lang === 'en'}
                    >
                      EN
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
    </div>
  );
}
