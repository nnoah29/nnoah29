'use client';

import { useEffect, useRef, useState } from 'react';
import { Lang, translateWithOverrides } from '@/lib/i18n';

export interface Testimonial {
  id: string;
  quote: string;
  quote_en: string | null;
  author: string;
  role: string;
  company: string;
  image_url: string | null;
}

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

function padIndex(n: number): string {
  return String(n).padStart(2, '0');
}

export function Testimonials({
  lang,
  initialTestimonials,
  overrides,
}: {
  lang: Lang;
  initialTestimonials?: Testimonial[];
  overrides?: Record<string, string>;
}) {
  const t = (key: string) => translateWithOverrides(lang, key, overrides);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(
    () => initialTestimonials ?? []
  );
  const [active, setActive] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    if (initialTestimonials !== undefined) {
      return () => {
        timersRef.current.forEach(clearTimeout);
      };
    }

    let cancelled = false;
    fetch('/api/testimonials')
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('Failed'))))
      .then((data: { testimonials: Testimonial[] }) => {
        if (!cancelled) {
          setTestimonials(data.testimonials ?? []);
          setActive(0);
        }
      })
      .catch(() => {
        if (!cancelled) setTestimonials([]);
      });

    return () => {
      cancelled = true;
      timersRef.current.forEach(clearTimeout);
    };
  }, [initialTestimonials]);

  if (testimonials.length === 0) {
    return null;
  }

  const current = testimonials[active];
  const quoteOf = (item: Testimonial): string =>
    lang === 'en' && item.quote_en ? item.quote_en : item.quote;

  const handleChange = (index: number) => {
    if (index === active || isTransitioning) return;
    setIsTransitioning(true);
    const t1 = setTimeout(() => {
      setActive(index);
      const t2 = setTimeout(() => setIsTransitioning(false), 50);
      timersRef.current.push(t2);
    }, 300);
    timersRef.current.push(t1);
  };

  const handlePrev = () => {
    const newIndex = active === 0 ? testimonials.length - 1 : active - 1;
    handleChange(newIndex);
  };

  const handleNext = () => {
    const newIndex = active === testimonials.length - 1 ? 0 : active + 1;
    handleChange(newIndex);
  };

  return (
    <div data-scope="testimonials">
      <section className="testi-editorial-area" id="testimonials">
        <div className="testi-container">
          <div className="row">
            <div className="col-lg-12 testi-section-header">
              <div className="wow fadeInUp delay-0-2s section-title">
                <h2 dangerouslySetInnerHTML={{ __html: t('testimonials.title') }} />
              </div>
            </div>
          </div>

          {/* Large index number and content */}
          <div className="testi-layout">
            <span className="testi-index">{padIndex(active + 1)}</span>

            <div className="testi-content">
              {/* Quote */}
              <blockquote className={`testi-quote${isTransitioning ? ' transitioning' : ''}`}>
                {quoteOf(current)}
              </blockquote>

              {/* Author info with hover reveal */}
              <div className={`testi-author-wrapper${isTransitioning ? ' transitioning' : ''}`}>
                <div className="testi-author-info">
                  <div className="testi-avatar-box">
                    {current.image_url ? (
                      <img src={current.image_url} alt={current.author} className="testi-avatar" />
                    ) : (
                      <span className="testi-avatar testi-avatar-initials">
                        {initials(current.author)}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="testi-author-name">{current.author}</p>
                    <p className="testi-author-role">
                      {current.role}
                      {current.role && current.company && (
                        <span className="testi-separator">/</span>
                      )}
                      <span className="testi-company">{current.company}</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="testi-navigation">
            <div className="testi-nav-left">
              <div className="testi-progress-bars">
                {testimonials.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChange(i)}
                    className="testi-progress-btn"
                  >
                    <span className={`testi-progress-line${i === active ? ' active' : ''}`}></span>
                  </button>
                ))}
              </div>
              <span className="testi-counter">
                {padIndex(active + 1)} / {padIndex(testimonials.length)}
              </span>
            </div>

            <div className="d-flex align-items-center" style={{ gap: '1.5rem' }}>
              <div className="testi-nav-arrows">
                <button type="button" onClick={handlePrev} className="testi-arrow-btn">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m15 18-6-6 6-6" />
                  </svg>
                </button>
                <button type="button" onClick={handleNext} className="testi-arrow-btn">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </button>
                <a href="#contact" className="testi-review-btn">
                  {t('testimonials.leaveReview')}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
