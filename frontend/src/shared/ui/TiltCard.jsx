import React, { useRef, useState } from 'react';

const GLOW_PALETTES = {
  emerald: 'rgba(16, 185, 129, 0.14)',
  amber: 'rgba(245, 158, 11, 0.14)',
  purple: 'rgba(168, 85, 247, 0.16)',
  cyan: 'rgba(34, 211, 238, 0.13)',
  none: 'transparent',
};

/**
 * transitions.dev 19-card-tilt + Aceternity glare/spotlight 3D reactive card.
 * Tracks pointer on the flat outer .t-tilt wrapper to prevent edge-tilt hover flicker.
 */
export default function TiltCard({
  children,
  className = '',
  cardClassName = '',
  glowColor = 'emerald',
  maxTilt = 10,
  onClick,
  ...props
}) {
  const outerRef = useRef(null);
  const cardRef = useRef(null);
  const [isHovering, setIsHovering] = useState(false);

  const handlePointerDown = (e) => {
    if (e.pointerType !== 'mouse' && outerRef.current) {
      try {
        outerRef.current.setPointerCapture(e.pointerId);
      } catch {
        // Ignore pointer capture errors
      }
    }
  };

  const handlePointerMove = (e) => {
    if (!outerRef.current || !cardRef.current) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const r = outerRef.current.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - r.left) / (r.width || 1)));
    const py = Math.min(1, Math.max(0, (e.clientY - r.top) / (r.height || 1)));

    setIsHovering(true);
    cardRef.current.classList.add('is-tilting');
    cardRef.current.style.setProperty('--tilt-ry', `${((px - 0.5) * maxTilt).toFixed(2)}deg`);
    cardRef.current.style.setProperty('--tilt-rx', `${((0.5 - py) * maxTilt).toFixed(2)}deg`);
    cardRef.current.style.setProperty('--tilt-gx', `${(px * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--tilt-gy', `${(py * 100).toFixed(1)}%`);
    cardRef.current.style.setProperty('--spotlight-x', `${(e.clientX - r.left).toFixed(1)}px`);
    cardRef.current.style.setProperty('--spotlight-y', `${(e.clientY - r.top).toFixed(1)}px`);
  };

  const handleReset = () => {
    setIsHovering(false);
    if (!cardRef.current) return;
    cardRef.current.classList.remove('is-tilting');
    cardRef.current.style.setProperty('--tilt-rx', '0deg');
    cardRef.current.style.setProperty('--tilt-ry', '0deg');
  };

  const spotlight = GLOW_PALETTES[glowColor] || GLOW_PALETTES.emerald;

  return (
    <div
      ref={outerRef}
      onClick={onClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handleReset}
      onPointerCancel={handleReset}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') handleReset();
      }}
      className={`t-tilt ${isHovering ? 'is-hover' : ''} ${className}`}
      {...props}
    >
      <div
        ref={cardRef}
        className={`t-tilt-card rounded-3xl bg-[#0e121b] border border-white/[0.08] h-full ${cardClassName}`}
      >
        {/* Subtle cursor spotlight tint */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px transition-opacity duration-300 z-0"
          style={{
            opacity: isHovering ? 1 : 0,
            background: `radial-gradient(480px circle at var(--spotlight-x, 50%) var(--spotlight-y, 50%), ${spotlight}, transparent 45%)`,
          }}
        />
        {/* transitions.dev layered screen-blended pointer glare */}
        <div aria-hidden="true" className="t-tilt-glare" />
        <div className="relative z-10 h-full">{children}</div>
      </div>
    </div>
  );
}
