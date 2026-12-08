import React from 'react';
import { IconShield, IconShieldCheck } from '@/shared/ui';

export default function AntifraudStatsCard({ blockedSkips = 0, attentionScore = 100 }) {
  const score = Math.min(100, Math.max(0, Math.round(Number(attentionScore) || 100)));

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
            Anti-Fraud Telemetry
          </span>
          <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400">
            <IconShield className="w-3.5 h-3.5 text-emerald-400" />
            Active Defense
          </span>
        </div>
        <h4 className="text-sm font-bold text-white">Attention Integrity & Bot Defense</h4>
        <p className="text-[11px] text-slate-400">
          Client-side anti-scrub interception, visibility tracking, and device attestation.
        </p>
      </div>

      <div className="my-5 grid grid-cols-2 gap-3">
        <div className="p-3.5 bg-[#09090b] rounded-lg border border-white/[0.08]">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">
            Integrity Score
          </span>
          <span className="text-2xl font-black text-emerald-400 block mt-0.5 font-mono">
            {score}%
          </span>
          <span className="text-[10px] text-slate-500">Valid attention streams</span>
        </div>

        <div className="p-3.5 bg-[#09090b] rounded-lg border border-white/[0.08]">
          <span className="text-[10px] font-bold uppercase text-slate-400 block">
            Blocked Scrub / Skips
          </span>
          <span className="text-2xl font-black text-white block mt-0.5 font-mono">
            {blockedSkips}
          </span>
          <span className="text-[10px] text-slate-500">Fast-forward / blur attacks</span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px]">
        <span className="text-slate-400">Protection Layers</span>
        <span className="font-semibold text-slate-300 flex items-center gap-1">
          Turnstile + Visibility + Timed Quiz
        </span>
      </div>
    </div>
  );
}
