'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export function Cursor() {
  const ballRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursorBall = ballRef.current;
    if (!cursorBall) return;

    let activeLink: HTMLAnchorElement | null = null;

    const onMouseMove = (e: MouseEvent) => {
      gsap.to(cursorBall, {
        duration: 0.3,
        x: e.clientX,
        y: e.clientY,
        opacity: 1,
        ease: 'power2.out',
      });
    };

    const onMouseOver = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const link = target?.closest('a') as HTMLAnchorElement | null;
      if (link && link !== activeLink) {
        activeLink = link;
        cursorBall.classList.add('hovered');
        gsap.to(cursorBall, {
          duration: 0.3,
          scale: 2,
          opacity: 0,
          ease: 'power2.out',
        });
      }
    };

    const onMouseOut = (e: MouseEvent) => {
      if (!activeLink) return;
      const related = e.relatedTarget as HTMLElement | null;
      if (!related || !activeLink.contains(related)) {
        activeLink = null;
        cursorBall.classList.remove('hovered');
        gsap.to(cursorBall, {
          duration: 0.3,
          scale: 1,
          opacity: 1,
          ease: 'power2.out',
        });
      }
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseover', onMouseOver);
    document.addEventListener('mouseout', onMouseOut);

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseover', onMouseOver);
      document.removeEventListener('mouseout', onMouseOut);
    };
  }, []);

  return (
    <div data-scope="cursor">
      <div className="progress-wrap cursor-pointer">
        <i className="ri-arrow-up-s-line"></i>
        <svg className="progress-circle svg-content" width="100%" height="100%" viewBox="-1 -1 102 102">
          <path d="M50,1 a49,49 0 0,1 0,98 a49,49 0 0,1 0,-98" />
        </svg>
      </div>

      <div id="magic-cursor">
        <div id="ball" ref={ballRef}></div>
      </div>

      <div className="body-overlay"></div>
    </div>
  );
}
