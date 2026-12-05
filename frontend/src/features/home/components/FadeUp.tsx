'use client';

import { useEffect, useRef, type ReactNode } from 'react';

// Fades a section up the first time it scrolls into view. Sections that are
// already on screen, and visitors who prefer reduced motion, see no animation.
export default function FadeUp({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.reveal = 'hidden';
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        element.dataset.reveal = 'shown';
        observer.disconnect();
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="transition-[opacity,translate] duration-200 ease-out data-[reveal=hidden]:translate-y-4 data-[reveal=hidden]:opacity-0"
    >
      {children}
    </div>
  );
}
