import React from 'react';

export default function GuestLayout({ children }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50/30 to-slate-100 flex flex-col justify-center items-center p-4 sm:p-6">
      <div className="w-full max-w-lg mb-6 text-center">
        <div className="inline-flex items-center gap-2 bg-emerald-100/70 text-emerald-800 text-xs font-semibold px-3 py-1 rounded-full mb-3 border border-emerald-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Attention Economy Platform
        </div>
        <h1 className="text-3xl font-black tracking-tight text-gray-900">
          Gursha <span className="text-emerald-600">.</span>
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Watch verified video ads, take 15s quizzes, and earn ETB rewards
        </p>
      </div>

      <div className="w-full max-w-lg bg-white p-6 sm:p-8 rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100">
        {children}
      </div>

      <footer className="mt-8 text-center text-xs text-gray-400">
        Gursha &copy; {new Date().getFullYear()} &middot; Built for Ethiopian viewers & advertisers
      </footer>
    </div>
  );
}
