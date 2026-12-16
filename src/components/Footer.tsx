'use client';

import { useState, MouseEvent } from 'react';
import { Lang, translateWithOverrides } from '@/lib/i18n';

export function Footer({
  lang,
  overrides,
}: {
  lang: Lang;
  overrides?: Record<string, string>;
}) {
  const t = (key: string) => translateWithOverrides(lang, key, overrides);
  const email = t('contact.emailAddressValue');
  const [mousePos, setMousePos] = useState({ x: -9999, y: -9999 });

  const radialMask = `radial-gradient(300px circle at ${mousePos.x}px ${mousePos.y}px, black, transparent)`;

  const onMouseMove = (event: MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setMousePos({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  };

  return (
    <div data-scope="footer">
      <footer className="main-footer" onMouseMove={onMouseMove}>
        {/* Infinite Grid: dim base layer (always visible) */}
        <div className="grid-layer grid-dim" aria-hidden="true">
          <svg className="grid-svg">
            <defs>
              <pattern id="grid-pattern-base-footer" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-pattern-base-footer)" />
          </svg>
        </div>

        {/* Infinite Grid: cursor-reveal layer (masked by radial gradient) */}
        <div
          className="grid-layer grid-reveal"
          aria-hidden="true"
          style={{
            maskImage: radialMask,
            WebkitMaskImage: radialMask,
          }}
        >
          <svg className="grid-svg">
            <defs>
              <pattern id="grid-pattern-reveal-footer" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-pattern-reveal-footer)" />
          </svg>
        </div>

        {/* Ambient glow blobs */}
        <div className="glow-container" aria-hidden="true">
          <div className="ambient-glow glow-gold"></div>
          <div className="ambient-glow glow-dark"></div>
        </div>

        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="footer-top">
                <p>{t('footer.prompt')}</p>
                <h2>
                  <a href={`mailto:${email}`}>
                    <span className="firstname">{t('footer.lets')}</span>{' '}
                    {t('footer.work')}
                  </a>
                </h2>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
