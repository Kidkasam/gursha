import React, { useEffect, useRef, useState } from 'react';

function formatNumeric(val, decimals) {
  const n = Number(val);
  const safe = Number.isFinite(n) ? n : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * transitions.dev 36-number-subtle-change — Quiet in-place cross-fade for live counters & headers.
 */
export default function SubtleCounter({
  value = 0,
  decimals = 2,
  prefix = '',
  suffix = '',
  className = '',
}) {
  const target = Number.isFinite(Number(value)) ? Number(value) : 0;
  const currentStr = formatNumeric(target, decimals);
  const prevValueRef = useRef(target);
  const [prevStr, setPrevStr] = useState(currentStr);
  const [dir, setDir] = useState(1);
  const [animating, setAnimating] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const prevVal = prevValueRef.current;
    const oldFormatted = formatNumeric(prevVal, decimals);

    if (oldFormatted === currentStr) return undefined;

    setDir(target >= prevVal ? 1 : -1);
    setPrevStr(oldFormatted);
    setAnimating(false);

    const frame = requestAnimationFrame(() => {
      prevValueRef.current = target;
      if (containerRef.current) {
        void containerRef.current.offsetHeight;
      }
      setAnimating(true);
    });

    const dur =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--subtle-dur')
      ) || 455;
    const timer = setTimeout(() => {
      setPrevStr(currentStr);
      setAnimating(false);
    }, dur + 30);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [currentStr, target, decimals]);

  const sameLength = prevStr.length === currentStr.length;

  return (
    <span
      ref={containerRef}
      aria-label={`${prefix}${currentStr}${suffix}`}
      style={{ '--subtle-dir': String(dir) }}
      className={`t-subtle-number ${animating ? 'is-animating' : ''} ${className}`}
    >
      {prefix && (
        <span aria-hidden="true" className="whitespace-pre">
          {prefix}
        </span>
      )}
      {[...currentStr].map((ch, idx) => {
        const changed = !sameLength || prevStr[idx] !== ch;
        if (!changed || !animating) {
          return (
            <span key={idx} className="whitespace-pre">
              {ch}
            </span>
          );
        }
        return (
          <span key={idx} className="t-subtle-slot">
            {sameLength && (
              <span className="t-subtle-old" aria-hidden="true">
                {prevStr[idx]}
              </span>
            )}
            <span className="t-subtle-new">{ch}</span>
          </span>
        );
      })}
      {suffix && (
        <span aria-hidden="true" className="whitespace-pre">
          {suffix}
        </span>
      )}
    </span>
  );
}
