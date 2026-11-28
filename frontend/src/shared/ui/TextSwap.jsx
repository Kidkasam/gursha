import React, { useEffect, useRef, useState } from 'react';

/**
 * transitions.dev 04-text-states-swap — three-phase blurred vertical text swap.
 */
export default function TextSwap({ text, className = '' }) {
  const [renderedText, setRenderedText] = useState(text);
  const elRef = useRef(null);
  const prevTextRef = useRef(text);

  useEffect(() => {
    if (text === prevTextRef.current) return;
    prevTextRef.current = text;
    const el = elRef.current;
    if (!el) {
      setRenderedText(text);
      return;
    }

    const dur =
      parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--text-swap-dur')) ||
      150;

    el.classList.add('is-exit');
    const timer = setTimeout(() => {
      setRenderedText(text);
      el.classList.remove('is-exit');
      el.classList.add('is-enter-start');
      void el.offsetHeight;
      el.classList.remove('is-enter-start');
    }, dur);

    return () => clearTimeout(timer);
  }, [text]);

  return (
    <span ref={elRef} className={`t-text-swap ${className}`}>
      {renderedText}
    </span>
  );
}
