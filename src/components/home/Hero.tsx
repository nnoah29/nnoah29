'use client';

import { useEffect, useRef, useState, MouseEvent, CSSProperties } from 'react';
import { Lang, translateWithOverrides } from '@/lib/i18n';
import { parallax } from '@/lib/parallax';
import { ConstructionBackground } from '@/components/construction-bg/ConstructionBackground';

export function Hero({
  lang,
  overrides,
  cvUrl = '/assets/cv_noah_toffa_fr.pdf',
  photoUrl = '/assets/images/about/me_nb.webp',
}: {
  lang: Lang;
  overrides?: Record<string, string>;
  cvUrl?: string;
  photoUrl?: string;
}) {
  const t = (key: string) => translateWithOverrides(lang, key, overrides);
  const heroStyle = {
    '--hero-photo-url': `url('${photoUrl}')`,
  } as CSSProperties;
  const [mousePos, setMousePos] = useState({ x: -9999, y: -9999 });
  const heroTitleRef = useRef<HTMLDivElement>(null);
  const heroLeftRef = useRef<HTMLDivElement>(null);
  const heroRightRef = useRef<HTMLDivElement>(null);
  const heroImgRef = useRef<HTMLDivElement>(null);

  const radialMask = `radial-gradient(300px circle at ${mousePos.x}px ${mousePos.y}px, black, transparent)`;

  const onMouseMove = (event: MouseEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setMousePos({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  };

  useEffect(() => {
    const applyTranslate = (el: HTMLElement | null, scrollY: number, speed: number) => {
      if (!el) return;
      const offset = parallax.calcOffset(scrollY, 0, speed);
      el.style.transform = `translateY(${-offset}px)`;
    };

    return parallax.subscribe((scrollY) => {
      applyTranslate(heroTitleRef.current, scrollY, 0.12);
      applyTranslate(heroLeftRef.current, scrollY, 0.07);
      applyTranslate(heroRightRef.current, scrollY, 0.09);
      applyTranslate(heroImgRef.current, scrollY, 0.18);
    });
  }, []);

  return (
    <div data-scope="hero">
      <section id="home" className="main-hero-area" style={heroStyle} onMouseMove={onMouseMove}>
        {/* Infinite Grid: dim base layer (always visible) */}
        <div className="grid-layer grid-dim" aria-hidden="true">
          <svg className="grid-svg">
            <defs>
              <pattern id="grid-pattern-base" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-pattern-base)" />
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
              <pattern id="grid-pattern-reveal" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="currentColor" strokeWidth="1" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid-pattern-reveal)" />
          </svg>
        </div>

        {/* Ambient glow blobs */}
        <div className="glow-container" aria-hidden="true">
          <div className="ambient-glow glow-gold"></div>
        </div>

        <ConstructionBackground />

        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="hero-content wow fadeInUp text-center delay-0-2s" ref={heroTitleRef}>
                <h2>
                  N<span className="stroke photo-o">o</span>ah <span className="stroke">TOFFA</span>
                </h2>
              </div>
            </div>
          </div>
          <div className="row row-2">
            <div className="col-lg-3 nido" ref={heroLeftRef}>
              <div className="d-flex flex-column">
                <div className="hero-content wow fadeInUp delay-0-2s">
                  <span style={{ whiteSpace: 'pre-wrap' }}>{t('hero.subtitle')}</span>
                </div>

                <div className="hero-content wow fadeInUp delay-0-2s">
                  <a className="theme-btn cv" href={cvUrl}>
                    {t('hero.cvButton')}
                  </a>
                </div>
              </div>
            </div>
            <div className="col-lg-6 me">
              <div className="hero-image" ref={heroImgRef}>
                <img src={photoUrl} alt="Noah TOFFA" width={900} height={1260} />
              </div>
            </div>
            <div className="col-lg-3" ref={heroRightRef}>
              <div className="hero-content wow fadeInUp delay-0-4s story">
                <p>
                  <span className="iam">{t('hero.iam')}</span>{' '}
                  <span className="title">{t('hero.title')}</span> <br />
                  {t('hero.description')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="glowing-divider"></div>
    </div>
  );
}
