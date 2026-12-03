import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ETHIOPIAN_RAILS } from './EthiopianBrands';
import TextSwap from './TextSwap';

/**
 * Dual-Row Ethiopian Disbursement Conveyor with live rotating TextSwap spotlight,
 * independent row pause on tile hover, and transitions.dev 17-tooltip sliding bubble.
 */
export default function EthiopianRailMatrix() {
  const groupRef = useRef(null);
  const tipRef = useRef(null);
  const textRef = useRef(null);
  const [showTip, setShowTip] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  // Continuously rotate spotlighted rail details when not hovering
  useEffect(() => {
    if (showTip) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % ETHIOPIAN_RAILS.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [showTip]);

  const rowA = [...ETHIOPIAN_RAILS, ...ETHIOPIAN_RAILS];
  const half = Math.ceil(ETHIOPIAN_RAILS.length / 2);
  const offsetRails = [...ETHIOPIAN_RAILS.slice(half), ...ETHIOPIAN_RAILS.slice(0, half)];
  const rowB = [...offsetRails, ...offsetRails];

  const handleEnter = (triggerEl, rail, idx) => {
    const group = groupRef.current;
    const tip = tipRef.current;
    const text = textRef.current;
    if (!group || !tip || !text) return;

    setActiveIndex(idx % ETHIOPIAN_RAILS.length);

    const alreadyShowing = tip.getAttribute('data-show') === 'true';
    text.textContent = `${rail.name} (${rail.amharic}) — ${rail.settlement}`;

    const cs = getComputedStyle(tip);
    const width = Math.ceil(
      text.scrollWidth + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)
    );
    const g = group.getBoundingClientRect();
    const r = triggerEl.getBoundingClientRect();
    const rawX = r.left - g.left + r.width / 2 - width / 2;
    const x = Math.max(8, Math.min(g.width - width - 8, rawX));

    if (!alreadyShowing) {
      tip.style.transition = 'none';
      tip.style.width = `${width}px`;
      tip.style.setProperty('--tt-x', `${x}px`);
      void tip.offsetWidth;
      tip.style.transition = '';
    } else {
      tip.style.width = `${width}px`;
      tip.style.setProperty('--tt-x', `${x}px`);
    }

    setShowTip(true);
  };

  const handleLeave = () => {
    setShowTip(false);
  };

  const activeRail = ETHIOPIAN_RAILS[activeIndex] || ETHIOPIAN_RAILS[0];

  const renderTile = (rail, key, rawIdx) => (
    <motion.button
      key={key}
      type="button"
      onMouseEnter={(e) => handleEnter(e.currentTarget, rail, rawIdx)}
      onFocus={(e) => handleEnter(e.currentTarget, rail, rawIdx)}
      onBlur={handleLeave}
      whileHover={{ y: -6, scale: 1.05 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 360, damping: 24 }}
      className={`t-tt-trigger group relative shrink-0 w-24 h-24 sm:w-28 sm:h-28 rounded-xl bg-[#111113] border border-white/[0.1] hover:border-emerald-500/40 p-3 flex flex-col items-center justify-center gap-2 shadow-xl transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-400/60`}
    >
      <div className="transition-transform duration-300 group-hover:scale-110">{rail.mark}</div>
      <div className="text-center leading-tight">
        <span className="text-[11px] font-black text-white block">{rail.name}</span>
        <span className="text-[9px] font-bold font-amharic text-zinc-400 block">
          {rail.amharic}
        </span>
      </div>
    </motion.button>
  );

  return (
    <div ref={groupRef} onMouseLeave={handleLeave} className="t-tt-group relative w-full block space-y-5">
      {/* Live Auto-Cycling Rail Spotlight Bar with Framer Motion AnimatePresence */}
      <div className="flex justify-center px-3">
        <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-[#111113] border border-white/[0.09] shadow-xl max-w-full min-h-[54px] overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeRail.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="flex items-center gap-3 min-w-0"
            >
              <div className="scale-75 -m-1 shrink-0">{activeRail.mark}</div>
              <div className="text-left min-w-0">
                <div className="text-xs font-bold text-white truncate">
                  {activeRail.name} ({activeRail.amharic})
                </div>
                <div className="text-[11px] font-mono text-emerald-400/90 truncate">
                  {activeRail.settlement}
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Shared transitions.dev sliding tooltip above rail rows */}
      <span
        ref={tipRef}
        role="tooltip"
        aria-hidden={!showTip}
        data-show={showTip ? 'true' : 'false'}
        className="t-tt text-xs font-bold shadow-2xl border border-white/[0.14] z-30"
      >
        <span ref={textRef} className="t-tt-text" />
      </span>

      {/* Masked Continuous Counter-Flowing Conveyor Rows */}
      <div
        className="space-y-4 overflow-hidden py-3"
        style={{
          maskImage: 'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
        }}
      >
        <div
          onMouseLeave={handleLeave}
          className="flex w-max gap-4 animate-marquee-slow hover:[animation-play-state:paused]"
        >
          {rowA.map((rail, i) => renderTile(rail, `a-${i}`, i))}
        </div>
        <div
          onMouseLeave={handleLeave}
          className="flex w-max gap-4 animate-marquee-reverse hover:[animation-play-state:paused]"
        >
          {rowB.map((rail, i) => renderTile(rail, `b-${i}`, i + 4))}
        </div>
      </div>
    </div>
  );
}
