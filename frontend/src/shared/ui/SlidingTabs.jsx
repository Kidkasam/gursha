import React, { useRef, useEffect, useCallback } from 'react';

/**
 * transitions.dev 16-tabs-sliding segmented control.
 * Measures active tab offsetLeft/offsetWidth to glide pill smoothly without jumping on mount.
 */
export default function SlidingTabs({
  tabs = [],
  activeId,
  onChange,
  className = '',
  tabClassName = '',
}) {
  const barRef = useRef(null);
  const pillRef = useRef(null);
  const tabRefs = useRef(new Map());
  const hasMountedRef = useRef(false);

  const moveTo = useCallback((id, animate) => {
    const pill = pillRef.current;
    const tab = tabRefs.current.get(id);
    if (!pill || !tab) return;

    if (!animate) {
      const prev = pill.style.transition;
      pill.style.transition = 'none';
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
      void pill.offsetWidth;
      pill.style.transition = prev;
    } else {
      pill.style.transform = `translateX(${tab.offsetLeft}px)`;
      pill.style.width = `${tab.offsetWidth}px`;
    }
  }, []);

  useEffect(() => {
    const id = activeId ?? tabs[0]?.id;
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      requestAnimationFrame(() => moveTo(id, false));
    } else {
      moveTo(id, true);
    }
  }, [activeId, tabs, moveTo]);

  useEffect(() => {
    const handleResize = () => moveTo(activeId ?? tabs[0]?.id, false);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [activeId, tabs, moveTo]);

  return (
    <div ref={barRef} className={`t-tabs overflow-x-auto max-w-full ${className}`} role="tablist">
      <span ref={pillRef} className="t-tabs-pill" aria-hidden="true" />
      {tabs.map((tab) => {
        const isSelected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              if (el) tabRefs.current.set(tab.id, el);
              else tabRefs.current.delete(tab.id);
            }}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange?.(tab.id)}
            className={`t-tab text-xs font-bold inline-flex items-center gap-1.5 ${tabClassName}`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
