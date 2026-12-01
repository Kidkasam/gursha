import React from 'react';
import { Link } from 'react-router-dom';
import { GurshaLogo } from '@/shared/ui';

export default function GuestLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#080a0f] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden font-sans text-slate-100">
      {/* Restrained editorial backdrop glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-72 bg-emerald-500/[0.06] rounded-full blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="w-full max-w-md mb-7 text-center relative z-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400/90 font-amharic mb-3">
          እንኳን ወደ ጉርሻ በደህና መጡ
        </p>

        <Link to="/" className="inline-flex justify-center mb-3">
          <GurshaLogo size="lg" />
        </Link>

        <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
          Verified Ethiopian video reward platform. Watch domestic brand campaigns, pass a 15-second comprehension check, and withdraw in ETB.
        </p>

        {/* Flat Typographic Settlement Rail Summary */}
        <p className="mt-4 pt-3 border-t border-white/[0.06] text-[11px] font-mono text-slate-400 tracking-wide">
          Telebirr · CBE Birr · Ethio Airtime · Chapa Escrow
        </p>
      </div>

      {/* Main Authentication Card */}
      <div className="w-full max-w-md bg-slate-900/95 backdrop-blur-xl p-6 sm:p-8 rounded-3xl shadow-2xl shadow-black/80 border border-slate-800 relative z-10">
        {children}
      </div>

      {/* Footer */}
      <footer className="mt-8 text-center text-xs text-slate-400 relative z-10">
        Gursha &copy; {new Date().getFullYear()} &middot; Verified Viewer Attention &middot; Addis Ababa, Ethiopia
      </footer>
    </div>
  );
}
