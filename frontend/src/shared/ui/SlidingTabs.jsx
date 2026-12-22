import React, { useId } from 'react';
import { motion } from 'framer-motion';

/**
 * Spring-animated segmented control backed by Framer Motion layoutId.
 * Uses a restrained obsidian surface pill instead of neon green highlight slop.
 */
export default function SlidingTabs({
  tabs = [],
  activeId,
  onChange,
  className = '',
  tabClassName = '',
}) {
  const layoutId = useId();

  return (
    <div
      className={`relative inline-flex items-center gap-0.5 p-1 rounded-lg bg-[#09090b] border border-white/[0.08] overflow-x-auto max-w-full ${className}`}
      role="tablist"
    >
      {tabs.map((tab) => {
        const isSelected = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange?.(tab.id)}
            className={`relative z-10 min-h-[40px] sm:min-h-[34px] px-3.5 py-2.5 sm:py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors duration-200 ${
              isSelected ? 'text-white' : 'text-slate-400 hover:text-slate-200'
            } ${tabClassName}`}
          >
            {isSelected && (
              <motion.span
                layoutId={`gursha-tab-${layoutId}`}
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 rounded-md bg-white/[0.08] border border-white/[0.12] pointer-events-none"
                aria-hidden="true"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
}
