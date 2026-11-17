import React from 'react';

export default function GuestLayout({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-emerald-950 to-slate-950 flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden font-sans">
      {/* Subtle Background Glows */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 right-10 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="w-full max-w-md mb-6 text-center relative z-10">
        <div className="inline-flex items-center gap-2 bg-emerald-500/10 text-emerald-300 text-xs font-bold px-3.5 py-1 rounded-full mb-4 border border-emerald-500/20 shadow-xs">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-amharic">እንኳን ወደ ጉርሻ በደህና መጡ</span>
        </div>

        <div className="flex items-center justify-center gap-3 mb-2">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-emerald-500 via-teal-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
            <span className="text-xl font-black font-amharic">ጉ</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-white flex items-center">
            Gursha<span className="text-emerald-400">.</span>
          </h1>
        </div>

        <p className="text-xs sm:text-sm text-slate-300 max-w-sm mx-auto leading-relaxed">
          The verified video reward platform. Watch sponsored brand ads, answer a 15-second quiz, and earn instant ETB.
        </p>

        {/* Local Gateway Badges */}
        <div className="flex items-center justify-center gap-2 mt-4">
          <span className="px-2.5 py-0.5 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] font-semibold text-amber-300">
            ቴሌብር Telebirr
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] font-semibold text-purple-300">
            CBE Birr
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-800/80 border border-slate-700 text-[11px] font-semibold text-emerald-300">
            Airtime
          </span>
        </div>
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
