import React from 'react';
import { useTranslation } from '@/shared/i18n';

/**
 * Custom architectural vector brand mark for Gursha (ጉርሻ).
 * Interlocks an Ethiopian diamond keystone (#D4AF37) with a precision play-wedge G monogram (#10B981).
 */
export default function GurshaLogo({
  size = 'md',
  showWordmark = true,
  showTagline = false,
  className = '',
}) {
  const sizes = {
    sm: { box: 'w-8 h-8', text: 'text-lg', tag: 'text-[9px]' },
    md: { box: 'w-10 h-10', text: 'text-xl', tag: 'text-[10px]' },
    lg: { box: 'w-12 h-12', text: 'text-2xl sm:text-3xl', tag: 'text-[11px]' },
  };
  const cfg = sizes[size] || sizes.md;
  const i18n = useTranslation();
  const tagline = i18n?.t
    ? i18n.t('common.brandTagline', 'Verified Attention · Ethiopia')
    : 'Verified Attention · Ethiopia';

  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={`${cfg.box} shrink-0 transition-transform duration-300`}
      >
        <rect
          x="1.25"
          y="1.25"
          width="37.5"
          height="37.5"
          rx="10.5"
          fill="#0B0F17"
          stroke="rgba(255,255,255,0.14)"
          strokeWidth="1.25"
        />
        {/* Woven diagonal play chevron forming geometric G silhouette */}
        <path
          d="M12.5 12L26.5 20L12.5 28V22.5L19.4 18.6L12.5 14.7V12Z"
          fill="#10B981"
        />
        <path
          d="M12.5 28L26.5 20L29.5 21.8L15.4 30.1L12.5 28Z"
          fill="#8CC63F"
          fillOpacity="0.82"
        />
        {/* Ethiopian Gold Tilf Keystone */}
        <path d="M20 8.5L22.6 11.1L20 13.7L17.4 11.1L20 8.5Z" fill="#D4AF37" />
      </svg>

      {showWordmark && (
        <div className="flex flex-col text-left leading-none">
          <span
            className={`${cfg.text} font-display font-extrabold tracking-tight text-white flex items-baseline gap-1.5`}
          >
            <span>
              Gursha<span className="text-emerald-400">.</span>
            </span>
            <span className="text-[0.6em] font-amharic font-semibold text-slate-400">
              ጉርሻ
            </span>
          </span>
          {showTagline && (
            <span className={`${cfg.tag} text-slate-400 font-medium mt-1 tracking-wide`}>
              {tagline}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
