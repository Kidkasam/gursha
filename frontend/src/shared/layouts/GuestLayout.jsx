import React from 'react';
import { Link } from 'react-router-dom';
import { GurshaLogo } from '@/shared/ui';
import { LanguageToggle, useTranslation } from '@/shared/i18n';

export default function GuestLayout({ children }) {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-[#09090b] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden font-sans text-zinc-100">
      {/* Top-right EN / አማ Language Switcher (in-flow on mobile to avoid input overlap on scroll) */}
      <div className="w-full max-w-md flex justify-end mb-3 relative z-20 sm:fixed sm:top-4 sm:right-4 sm:w-auto sm:mb-0">
        <LanguageToggle />
      </div>

      {/* Restrained editorial backdrop glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[560px] h-72 bg-emerald-500/[0.05] rounded-full blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="w-full max-w-md mb-7 text-center relative z-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400/90 font-amharic mb-3">
          {t('auth.guestWelcome')}
        </p>

        <Link to="/" className="inline-flex justify-center mb-3">
          <GurshaLogo size="lg" />
        </Link>

        <p className="text-xs sm:text-sm text-zinc-400 max-w-sm mx-auto leading-relaxed">
          {t('auth.guestSubtitle')}
        </p>

        {/* Flat Typographic Settlement Rail Summary */}
        <p className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] font-mono text-zinc-400 tracking-wide">
          {t('auth.guestRails')}
        </p>
      </div>

      {/* Main Authentication Card */}
      <div className="w-full max-w-md bg-[#111113] p-6 sm:p-8 rounded-xl shadow-2xl shadow-black/80 border border-white/[0.08] relative z-10">
        {children}
      </div>

      {/* Footer */}
      <footer className="mt-8 text-center text-xs text-zinc-500 relative z-10 space-y-2">
        <p>{t('auth.guestFooter', { year: new Date().getFullYear() })}</p>
        <div className="flex items-center justify-center gap-4 text-[11px]">
          <Link to="/terms" className="hover:text-emerald-400 transition">
            {t('auth.termsLinkText')}
          </Link>
          <span className="text-zinc-700">·</span>
          <Link to="/privacy" className="hover:text-emerald-400 transition">
            {t('auth.privacyLinkText')}
          </Link>
          <span className="text-zinc-700">·</span>
          <Link to="/anti-fraud" className="hover:text-emerald-400 transition">
            {t('auth.antiFraudLinkText')}
          </Link>
        </div>
      </footer>
    </div>
  );
}
