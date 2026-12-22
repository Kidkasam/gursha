import React from 'react';
import { useTranslation } from './LanguageContext';

/**
 * Compact matte-zinc EN / አማ language switcher adhering strictly to 60/30/10 styling.
 */
export default function LanguageToggle({ className = '' }) {
  const { lang, setLang } = useTranslation();

  return (
    <div
      role="group"
      aria-label="Language switcher"
      className={`inline-flex items-center p-0.5 rounded-lg bg-[#111113] border border-white/[0.08] text-[11px] font-mono ${className}`}
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`min-h-[40px] min-w-[38px] sm:min-h-[30px] sm:min-w-0 px-2.5 py-1.5 sm:px-2 sm:py-1 rounded-md transition-colors inline-flex items-center justify-center ${
          lang === 'en'
            ? 'bg-white/[0.08] text-white border border-white/[0.12] border-b-emerald-400'
            : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('am')}
        className={`min-h-[40px] min-w-[38px] sm:min-h-[30px] sm:min-w-0 px-2.5 py-1.5 sm:px-2 sm:py-1 rounded-md font-amharic transition-colors inline-flex items-center justify-center ${
          lang === 'am'
            ? 'bg-white/[0.08] text-emerald-400 border border-white/[0.12]'
            : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
        }`}
      >
        አማ
      </button>
    </div>
  );
}
