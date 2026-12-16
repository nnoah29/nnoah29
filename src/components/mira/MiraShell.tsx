'use client';

import { ReactNode, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MIRA_EN, MIRA_FR, MiraLang } from '@/lib/mira-content';
import { saveLang } from '@/lib/i18n';
import { MiraIcon } from './MiraIcon';

export function MiraShell({ lang, children }: { lang: MiraLang; children: ReactNode }) {
  const pathname = usePathname();
  const c = lang === 'fr' ? MIRA_FR : MIRA_EN;

  const homeUrl = `/${lang}/mira`;
  const privacyUrl = `/${lang}/mira/privacy`;
  const termsUrl = `/${lang}/mira/terms`;
  const otherLangUrl = (pathname || homeUrl).replace(
    /^\/(en|fr)(?=\/)/,
    lang === 'fr' ? '/en' : '/fr'
  );

  useEffect(() => {
    saveLang(lang);
    const html = document.documentElement;
    const previousLang = html.lang;
    const previousBackground = document.body.style.backgroundColor;

    html.lang = lang;
    document.body.style.backgroundColor = '#1b1b1b';

    return () => {
      html.lang = previousLang;
      document.body.style.backgroundColor = previousBackground;
    };
  }, [lang]);

  return (
    <div data-scope="mira-shell">
      <div className="mira">
        <a className="skip" href="#mira-contenu">
          {c.skip}
        </a>

        <header className="top">
          <div className="wrap">
            <Link className="brand" href={homeUrl} aria-label="MIRA">
              <svg className="logo-mark" viewBox="0 0 200 200" aria-hidden="true">
                <path
                  d="M30 118V30H170V170H82"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                />
                <path
                  d="M75.21 124V60.41H94.58L99.93 99.18L105.24 60.41H124.79V124H113.15V78.18L105.85 124H94.44L86.7 78.18V124Z"
                  fill="currentColor"
                />
              </svg>
              <span>
                MI<em>RA</em>
              </span>
            </Link>
            <nav aria-label="Main">
              <Link
                href={privacyUrl}
                className={pathname === privacyUrl ? 'active' : undefined}
                aria-current={pathname === privacyUrl ? 'page' : undefined}
              >
                {c.nav.privacy}
              </Link>
            </nav>
            <Link
              className="lang"
              href={otherLangUrl}
              hrefLang={c.nav.switchTo.toLowerCase()}
              aria-label={c.nav.switchLabel}
            >
              {c.nav.switchTo}
            </Link>
            <a
              className="portfolio"
              href="https://www.toffanoah.com"
              target="_blank"
              rel="noopener noreferrer"
            >
              {c.nav.portfolio}
            </a>
            <Link className="cta" href={`${homeUrl}#telecharger`}>
              <MiraIcon name="download" /> {c.nav.download}
            </Link>
          </div>
        </header>

        <main id="mira-contenu">{children}</main>

        <footer className="foot">
          <div className="wrap">
            <span>
              {c.footer.creditPrefix}
              <a href="https://www.toffanoah.com" target="_blank" rel="noopener noreferrer">
                {c.footer.author}
              </a>
              {c.footer.creditSuffix}
            </span>
            <nav aria-label="Footer">
              <Link href={privacyUrl}>{c.footer.privacy}</Link>
              <Link href={termsUrl}>{c.footer.terms}</Link>
              <a href="https://github.com/nnoah29/MIRA">{c.footer.source}</a>
              <a href="mailto:iam@toffanoah.com">{c.footer.contact}</a>
            </nav>
          </div>
        </footer>
      </div>
    </div>
  );
}
