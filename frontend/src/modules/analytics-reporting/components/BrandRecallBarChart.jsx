import React from 'react';
import { IconShieldCheck } from '@/shared/ui';

export default function BrandRecallBarChart({ recallRate = 0, passedCount = 0, totalViews = 0 }) {
  const percentage = Math.min(100, Math.max(0, Math.round(Number(recallRate) || 0)));
  const benchmark = 80; // Gursha quality benchmark

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-xl flex flex-col justify-between">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Audience Comprehension
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-500/30">
            <IconShieldCheck className="w-3 h-3 text-emerald-400" />
            15s Recall
          </span>
        </div>
        <h4 className="text-sm font-bold text-white">Brand Recall & Recall Rate</h4>
        <p className="text-[11px] text-slate-400">
          Percentage of viewers who correctly identified key brand attributes within 15 seconds.
        </p>
      </div>

      <div className="my-5 space-y-2">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-white tracking-tight">
              {percentage}%
            </span>
            <span className="text-xs text-slate-400 font-medium">recall rate</span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            {passedCount} / {totalViews || passedCount} passed
          </span>
        </div>

        {/* Progress bar with benchmark marker */}
        <div className="relative w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              percentage >= benchmark ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50' : 'bg-amber-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-[10px] text-slate-500 pt-0.5">
          <span>0%</span>
          <span className="text-slate-400 font-semibold">Gursha Target: {benchmark}%</span>
          <span>100%</span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px]">
        <span className="text-slate-400">Verification Status</span>
        <span className={`font-bold ${percentage >= benchmark ? 'text-emerald-400' : 'text-slate-300'}`}>
          {percentage >= benchmark ? 'High Attention Retention' : 'Standard Retention'}
        </span>
      </div>
    </div>
  );
}
