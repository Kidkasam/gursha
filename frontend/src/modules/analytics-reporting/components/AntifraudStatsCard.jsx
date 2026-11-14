import React from 'react';
import { IconShield, IconShieldCheck } from '@/shared/ui';

export default function AntifraudStatsCard({ blockedSkips = 0, attentionScore = 100 }) {
  const score = Math.min(100, Math.max(0, Math.round(Number(attentionScore) || 100)));

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Anti-Fraud Telemetry
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            <IconShield className="w-3 h-3 text-emerald-600" />
            Active Defense
          </span>
        </div>
        <h4 className="text-sm font-bold text-slate-900">Attention Integrity & Bot Defense</h4>
        <p className="text-[11px] text-slate-500">
          Client-side anti-scrub interception, visibility tracking, and device attestation.
        </p>
      </div>

      <div className="my-5 grid grid-cols-2 gap-3">
        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">
            Integrity Score
          </span>
          <span className="text-2xl font-black text-emerald-600 block mt-0.5">
            {score}%
          </span>
          <span className="text-[10px] text-slate-500">Valid attention streams</span>
        </div>

        <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">
            Blocked Scrub / Skips
          </span>
          <span className="text-2xl font-black text-slate-900 block mt-0.5">
            {blockedSkips}
          </span>
          <span className="text-[10px] text-slate-500">Fast-forward / blur attacks</span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <span className="text-slate-500">Protection Layers</span>
        <span className="font-semibold text-slate-700 flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Turnstile + Visibility + Timed Quiz
        </span>
      </div>
    </div>
  );
}
