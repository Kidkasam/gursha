import React, { useEffect, useRef } from 'react';

/**
 * transitions.dev 10-success-check — calibrated SVG path stroke-draw with Y-bob, rotate & blur.
 */
export default function SuccessCheck({ active = true, className = 'w-10 h-10' }) {
  const wrapRef = useRef(null);
  const pathRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const path = pathRef.current;
    if (!wrap || !path) return;

    try {
      const len = Math.ceil(path.getTotalLength()) + 2;
      wrap.style.setProperty('--check-path-len', String(len));
    } catch {
      wrap.style.setProperty('--check-path-len', '30');
    }

    if (active) {
      wrap.setAttribute('data-state', 'out');
      void wrap.offsetWidth;
      wrap.setAttribute('data-state', 'in');
    } else {
      wrap.setAttribute('data-state', 'out');
    }
  }, [active]);

  return (
    <span
      ref={wrapRef}
      className={`t-success-check ${className}`}
      data-state="out"
      aria-hidden="true"
    >
      <svg className="w-full h-full" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path ref={pathRef} d="M20 6L9 17L4 12" />
      </svg>
    </span>
  );
}
