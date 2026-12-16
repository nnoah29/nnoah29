'use client';

type ScrollListener = (scrollY: number) => void;

const MOBILE_FACTOR = 0.75;

class ParallaxManager {
  private listeners = new Set<ScrollListener>();
  private isMobile = false;
  private initialized = false;

  private init(): void {
    if (this.initialized || typeof window === 'undefined') return;
    this.initialized = true;
    this.isMobile = window.matchMedia('(max-width: 768px)').matches;
    window.addEventListener('scroll', this.onScroll, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });
  }

  private onScroll = (): void => {
    const y = window.scrollY;
    this.listeners.forEach((cb) => cb(y));
  };

  private onResize = (): void => {
    this.isMobile = window.matchMedia('(max-width: 768px)').matches;
  };

  subscribe(cb: ScrollListener): () => void {
    this.init();
    this.listeners.add(cb);
    if (typeof window !== 'undefined') {
      cb(window.scrollY);
    }
    return () => {
      this.listeners.delete(cb);
    };
  }

  calcOffset(scrollY: number, elementTop: number, speed: number): number {
    const factor = this.isMobile ? MOBILE_FACTOR : 1;
    return (scrollY - elementTop) * speed * factor;
  }
}

export const parallax = new ParallaxManager();
