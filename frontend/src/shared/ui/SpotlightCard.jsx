import React, { useRef, useState } from 'react';

const GLOW_PALETTES = {
  emerald: {
    spotlight: 'rgba(16, 185, 129, 0.14)',
    borderHover: 'hover:border-emerald-500/40',
  },
  amber: {
    spotlight: 'rgba(245, 158, 11, 0.14)',
    borderHover: 'hover:border-amber-500/40',
  },
  purple: {
    spotlight: 'rgba(168, 85, 247, 0.15)',
    borderHover: 'hover:border-purple-500/40',
  },
  cyan: {
    spotlight: 'rgba(34, 211, 238, 0.13)',
    borderHover: 'hover:border-cyan-500/40',
  },
  none: {
    spotlight: 'transparent',
    borderHover: 'hover:border-white/15',
  },
};

/**
 * Layer3 / Linear-inspired surface card with 60fps cursor-tracking radial spotlight glow.
 */
export default function SpotlightCard({
  children,
  className = '',
  glowColor = 'emerald',
  onClick,
  as: Component = 'div',
  ...props
}) {
  const cardRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const palette = GLOW_PALETTES[glowColor] || GLOW_PALETTES.emerald;

  const handleMouseMove = (e) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    cardRef.current.style.setProperty('--spotlight-x', `${x}px`);
    cardRef.current.style.setProperty('--spotlight-y', `${y}px`);
  };

  return (
    <Component
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={onClick}
      className={`relative rounded-3xl bg-[#0e121b] border border-white/[0.07] ${palette.borderHover} hover:bg-[#131824] transition-all duration-200 overflow-hidden ${className}`}
      {...props}
    >
      {/* Dynamic cursor-tracking ambient radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px transition-opacity duration-300 z-0"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(520px circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), ${palette.spotlight}, transparent 45%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </Component>
  );
}
