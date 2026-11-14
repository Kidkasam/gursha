import React from 'react';
import { IconShieldCheck } from '@/shared/ui';

export default function BrandRecallBarChart({ recallRate = 0, passedCount = 0, totalViews = 0 }) {
  const percentage = Math.min(100, Math.max(0, Math.round(Number(recallRate) || 0)));
  const benchmark = 80; // Gursha quality benchmark

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Audience Comprehension
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            <IconShieldCheck className="w-3 h-3 text-emerald-600" />
            15s Recall
          </span>
        </div>
        <h4 className="text-sm font-bold text-slate-900">Brand Recall & Recall Rate</h4>
        <p className="text-[11px] text-slate-500">
          Percentage of viewers who correctly identified key brand attributes within 15 seconds.
        </p>
      </div>

      <div className="my-5 space-y-2">
        <div className="flex items-baseline justify-between">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl font-black text-slate-950 tracking-tight">
              {percentage}%
            </span>
            <span className="text-xs text-slate-400 font-medium">recall rate</span>
          </div>
          <span className="text-[11px] text-slate-500 font-mono">
            {passedCount} / {totalViews || passedCount} passed
          </span>
        </div>

        {/* Progress bar with benchmark marker */}
        <div className="relative w-full bg-slate-100 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              percentage >= benchmark ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
            style={{ width: `${percentage}%` }}
          />
        </div>

        <div className="flex justify-between items-center text-[10px] text-slate-400 pt-0.5">
          <span>0%</span>
          <span className="text-slate-500 font-semibold">Gursha Target: {benchmark}%</span>
          <span>100%</span>
        </div>
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <span className="text-slate-500">Verification Status</span>
        <span className={`font-bold ${percentage >= benchmark ? 'text-emerald-700' : 'text-slate-700'}`}>
          {percentage >= benchmark ? 'High Attention Retention' : 'Standard Retention'}
        </span>
      </div>
    </div>
  );
}
