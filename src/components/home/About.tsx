'use client';

import { useEffect, useRef } from 'react';
import { Lang, translate } from '@/lib/i18n';
import { parallax } from '@/lib/parallax';

export function About({ lang }: { lang: Lang }) {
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
              <h6>{translate(lang, 'about.title')}</h6>
              <h2 data-text="Digital">
                {translate(lang, 'about.heading')} <span>Digital</span>
              </h2>
            </div>
            <div className="some-word2" ref={aboutSubRef}>
              <h4>{translate(lang, 'about.subheading')}</h4>
            </div>
            <div className="story" ref={aboutStoryRef}>
              <p>
                {translate(lang, 'about.iam')} <strong>{translate(lang, 'about.name')}</strong>
                {translate(lang, 'about.paragraph1')}
              </p>
              <p>{translate(lang, 'about.paragraph2')}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
