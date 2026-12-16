'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import Script from 'next/script';
import { gsap } from 'gsap';
import { Analytics } from '@vercel/analytics/react';

declare global {
  interface Window {
    gsap?: typeof gsap;
    ScrollTrigger?: { update: () => void };
    Lenis?: new () => {
      on: (event: string, cb: () => void) => void;
      raf: (time: number) => void;
      destroy?: () => void;
    };
    WOW?: new (opts: Record<string, unknown>) => { init: () => void };
  }
}

export function PreloaderAndScripts() {
  const preloaderRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGPathElement>(null);
  const preloaderRanRef = useRef(false);
  const lenisInitializedRef = useRef(false);
  const pathname = usePathname();

  useEffect(() => {
    if (preloaderRanRef.current) return;

    const runPreloader = () => {
      if (preloaderRanRef.current) return;
      preloaderRanRef.current = true;
      const svg = svgRef.current;
      const preloader = preloaderRef.current;
      if (!svg || !preloader) return;

      const tl = gsap.timeline();
      const curve = 'M0 502S175 272 500 272s500 230 500 230V0H0Z';
      const flat = 'M0 2S175 1 500 1s500 1 500 1V0H0Z';

      tl.to('.preloader-heading .load-text , .preloader-heading .cont', {
        delay: 0.1,
        y: -100,
        opacity: 0,
      });
      tl.to(svg, {
        duration: 0.3,
        attr: { d: curve },
        ease: 'power2.easeIn',
      }).to(svg, {
        duration: 0.3,
        attr: { d: flat },
        ease: 'power2.easeOut',
      });
      tl.to(preloader, {
        duration: 0.3,
        y: -1500,
      });
      tl.to(preloader, {
        zIndex: -1,
        display: 'none',
      });
    };

    if (document.readyState === 'complete') {
      runPreloader();
    } else {
      window.addEventListener('load', runPreloader, { once: true });
      return () => window.removeEventListener('load', runPreloader);
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const siteHeader = document.querySelector('.main-header');
      const scrollLink = document.querySelector('.scroll-top');
      if (siteHeader) {
        if (window.scrollY >= 100) {
          siteHeader.classList.add('fixed-header');
          if (scrollLink) {
            gsap.to(scrollLink, { duration: 0.3, opacity: 1, display: 'block' });
          }
        } else {
          siteHeader.classList.remove('fixed-header');
          if (scrollLink) {
            gsap.to(scrollLink, { duration: 0.3, opacity: 0, display: 'none' });
          }
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const initLenisAndWow = () => {
    if (!lenisInitializedRef.current && window.Lenis && window.gsap && window.ScrollTrigger) {
      lenisInitializedRef.current = true;
      const lenis = new window.Lenis();
      lenis.on('scroll', window.ScrollTrigger.update);
      window.gsap.ticker.add((time: number) => {
        lenis.raf(time * 1000);
      });
      window.gsap.ticker.lagSmoothing(0);
    }
    if (window.WOW && document.querySelector('.wow')) {
      new window.WOW({
        boxClass: 'wow',
        animateClass: 'animated',
        offset: 0,
        mobile: true,
        live: true,
      }).init();
    }
  };

  useEffect(() => {
    initLenisAndWow();
  }, [pathname]);

  return (
    <>
      <div className="preloader" ref={preloaderRef}>
        <svg viewBox="0 0 1000 1000" preserveAspectRatio="none">
          <path
            id="preloaderSvg"
            ref={svgRef}
            d="M0,1005S175,995,500,995s500,5,500,5V0H0Z"
          />
        </svg>
        <div className="preloader-heading">
          <div className="load-text">
            <span>&#64;</span>
            <span>n</span>
            <span>n</span>
            <span>o</span>
            <span>a</span>
            <span>h</span>
            <span>2</span>
            <span>9</span>
          </div>
        </div>
      </div>

      <Script src="/assets/js/gsap.min.js" strategy="afterInteractive" onLoad={initLenisAndWow} />
      <Script src="/assets/js/ScrollTrigger.min.js" strategy="afterInteractive" onLoad={initLenisAndWow} />
      <Script src="/assets/js/lenis.js" strategy="afterInteractive" onLoad={initLenisAndWow} />
      <Script src="/assets/js/wow.min.js" strategy="afterInteractive" onLoad={initLenisAndWow} />
      <Analytics />
    </>
  );
}
