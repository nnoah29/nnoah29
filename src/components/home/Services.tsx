'use client';

import { useEffect, useRef } from 'react';
import { Lang, translateWithOverrides } from '@/lib/i18n';
import { parallax } from '@/lib/parallax';

export function Services({
  lang,
  overrides,
}: {
  lang: Lang;
  overrides?: Record<string, string>;
}) {
  const t = (key: string) => translateWithOverrides(lang, key, overrides);
  const sectionTitleRef = useRef<HTMLDivElement>(null);
  const serviceItemRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const applyTranslate = (el: HTMLElement | null, scrollY: number, speed: number) => {
      if (!el) return;
      if (window.innerWidth <= 768) {
        el.style.transform = 'none';
        return;
      }
      const top = el.getBoundingClientRect().top + scrollY - window.innerHeight / 2;
      const offset = parallax.calcOffset(scrollY, top, speed);
      el.style.transform = `translateY(${-offset}px)`;
    };

    const speeds = [0.16, 0.24, 0.2, 0.28];

    return parallax.subscribe((scrollY) => {
      applyTranslate(sectionTitleRef.current, scrollY, 0.2);
      serviceItemRefs.current.forEach((item, i) => {
        applyTranslate(item, scrollY, speeds[i] ?? 0.18);
      });
    });
  }, []);

  const items = [
    { num: '01', key: 'systemsProgramming', delay: 'delay-0-2s' },
    { num: '02', key: 'fullStackDevelopment', delay: 'delay-0-4s' },
    { num: '03', key: 'softwareArchitecture', delay: 'delay-0-6s' },
    { num: '04', key: 'networkBackendEngineering', delay: 'delay-0-8s' },
  ];

  return (
    <div data-scope="services">
      <section id="services" className="services-area">
        <div className="services-noise" aria-hidden="true"></div>

        <div className="container">
          <div className="services-header wow fadeInUp delay-0-2s" ref={sectionTitleRef}>
            <h2>{t('services.title')}</h2>
          </div>

          <div className="services-list">
            {items.map((item, i) => (
              <div
                key={item.num}
                className={`service-row wow fadeInUp ${item.delay}`}
                ref={(el) => {
                  serviceItemRefs.current[i] = el;
                }}
              >
                <div className="service-index">
                  <span className="service-num">{item.num}</span>
                  <div className="service-line"></div>
                </div>
                <div className="service-body">
                  <h4>{t(`services.${item.key}.title`)}</h4>
                  <p>{t(`services.${item.key}.description`)}</p>
                </div>
                <div className="service-arrow">
                  <i className="ri-arrow-right-up-line"></i>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
