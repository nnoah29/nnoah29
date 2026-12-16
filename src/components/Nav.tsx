'use client';

import { useEffect, useState } from 'react';
import { Lang, translateWithOverrides } from '@/lib/i18n';

const SECTIONS = [
  { id: 'home', num: '01', name: 'Home' },
  { id: 'about', num: '02', name: 'About' },
  { id: 'services', num: '03', name: 'Services' },
  { id: 'portfolio', num: '04', name: 'Portfolio' },
  { id: 'testimonials', num: '05', name: 'Reviews' },
  { id: 'blog', num: '06', name: 'Blog' },
  { id: 'contact', num: '07', name: 'Contact' },
] as const;

export function Nav({
  lang,
  overrides,
}: {
  lang: Lang;
  overrides?: Record<string, string>;
}) {
  const [activeSection, setActiveSection] = useState<string>('home');

  useEffect(() => {
    const onScroll = () => {
      const scrollPosition = window.scrollY + window.innerHeight / 2;
      for (const section of SECTIONS) {
        const element = document.getElementById(section.id);
        if (element) {
          const rect = element.getBoundingClientRect();
          const top = rect.top + window.scrollY;
          const bottom = top + rect.height;
          if (scrollPosition >= top && scrollPosition <= bottom) {
            setActiveSection(section.id);
          }
        }
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const scrollTo = (sectionId: string) => {
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div data-scope="nav">
      <div className="side-nav">
        <div className="nav-items">
          {SECTIONS.map((sec) => (
            <div
              key={sec.id}
              className={`nav-item${activeSection === sec.id ? ' active' : ''}`}
              onClick={() => scrollTo(sec.id)}
            >
              <span className="nav-num">{sec.num}</span>
              <span className="nav-name">
                {translateWithOverrides(lang, `nav.${sec.id}`, overrides)}
              </span>
              <span className="nav-line"></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
