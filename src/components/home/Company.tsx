'use client';

import { useEffect, useRef } from 'react';

export function Company() {
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || scroller.getAttribute('data-animated') === 'true') return;

    scroller.setAttribute('data-animated', 'true');
    const scrollerInner = scroller.querySelector('.scroller__inner');
    if (!scrollerInner) return;

    const scrollerContent = Array.from(scrollerInner.children);
    scrollerContent.forEach((item) => {
      const duplicatedItem = item.cloneNode(true) as HTMLElement;
      duplicatedItem.setAttribute('aria-hidden', 'true');
      scrollerInner.appendChild(duplicatedItem);
    });
  }, []);

  return (
    <div data-scope="company">
      <div className="company-design-area" id="company">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="company-list">
                <div className="scroller" data-direction="left" data-speed="slow" ref={scrollerRef}>
                  <div className="scroller__inner">
                    <img src="/assets/images/client-logos/partner1.png" alt="Company" />
                    <img src="/assets/images/client-logos/partner2.png" alt="Company" />
                    <img src="/assets/images/client-logos/partner3.png" alt="Company" />
                    <img src="/assets/images/client-logos/partner4.png" alt="Company" />
                    <img src="/assets/images/client-logos/partner5.png" alt="Company" />
                    <img src="/assets/images/client-logos/partner1.png" alt="Company" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
