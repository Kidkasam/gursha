import React, { useEffect, useRef, useState } from 'react';

/**
 * Scroll-triggered wrapper driving transitions.dev 18-texts-reveal (.t-stagger / .is-shown).
 */
export default function ScrollReveal({
  children,
  className = '',
  threshold = 0.08,
  rootMargin = '0px 0px -6% 0px',
  replayKey,
}) {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setShown(true);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, rootMargin]);

  useEffect(() => {
    if (replayKey === undefined) return undefined;
    setShown(false);
    const raf = requestAnimationFrame(() => {
      if (ref.current) void ref.current.offsetHeight;
      setShown(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [replayKey]);

  return (
    <div ref={ref} className={`t-stagger ${shown ? 'is-shown' : ''} ${className}`}>
      {children}
    </div>
  );
}
