import React, { useRef, useState } from 'react';

const GLOW_PALETTES = {
  emerald: {
    spotlight: 'rgba(16, 185, 129, 0.10)',
    borderHover: 'hover:border-emerald-500/35',
  },
  amber: {
    spotlight: 'rgba(255, 255, 255, 0.05)',
    borderHover: 'hover:border-white/20',
  },
  purple: {
    spotlight: 'rgba(255, 255, 255, 0.05)',
    borderHover: 'hover:border-white/20',
  },
  cyan: {
    spotlight: 'rgba(255, 255, 255, 0.05)',
    borderHover: 'hover:border-white/20',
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
      className={`relative rounded-xl bg-[#111113] border border-white/[0.08] ${palette.borderHover} hover:bg-[#151519] transition-all duration-200 overflow-hidden ${className}`}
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
