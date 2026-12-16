'use client';

import { useEffect, useRef } from 'react';
import { Lang, translateWithOverrides } from '@/lib/i18n';
import { parallax } from '@/lib/parallax';

export function About({
  lang,
  overrides,
}: {
  lang: Lang;
  overrides?: Record<string, string>;
}) {
  const t = (key: string) => translateWithOverrides(lang, key, overrides);
  const aboutTitleRef = useRef<HTMLDivElement>(null);
  const aboutSubRef = useRef<HTMLDivElement>(null);
  const aboutStoryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const applyTranslate = (el: HTMLElement | null, scrollY: number, speed: number) => {
      if (!el) return;
      if (window.innerWidth <= 768) {
        el.style.transform = 'none';
        return;
      }
      const top = el.getBoundingClientRect().top + scrollY - window.innerHeight / 8;
      const offset = parallax.calcOffset(scrollY, top, speed);
      el.style.transform = `translateY(${-offset}px)`;
    };

    return parallax.subscribe((scrollY) => {
      applyTranslate(aboutTitleRef.current, scrollY, 0.22);
      applyTranslate(aboutSubRef.current, scrollY, 0.16);
      applyTranslate(aboutStoryRef.current, scrollY, 0.13);
    });
  }, []);

  return (
    <div data-scope="about">
      <section className="about-area" id="about">
        <div className="about-div">
          <div style={{ display: 'flex', flexWrap: 'wrap' }}>
            <div className="some-word1" ref={aboutTitleRef}>
              <h6>{t('about.title')}</h6>
              <h2 data-text="Digital">
                {t('about.heading')} <span>Digital</span>
              </h2>
            </div>
            <div className="some-word2" ref={aboutSubRef}>
              <h4>{t('about.subheading')}</h4>
            </div>
            <div className="story" ref={aboutStoryRef}>
              <p>
                {t('about.iam')} <strong>{t('about.name')}</strong>
                {t('about.paragraph1')}
              </p>
              <p>{t('about.paragraph2')}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
