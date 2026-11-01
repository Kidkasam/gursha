import React from 'react';
import { formatETB } from '@/shared/utils';
import { Button } from '@/shared/ui';

export default function CampaignCard({ campaign, onWatch }) {
  if (!campaign) return null;

  const reward = campaign.reward_per_view ?? campaign.reward_amount ?? 2.50;
  const status = campaign.status || 'active';
  const remainingBudget = campaign.remaining_budget ?? campaign.budget ?? 0;

  return (
    <div className="group rounded-2xl border border-slate-200/90 bg-white hover:border-emerald-300 shadow-xs hover:shadow-lg transition-all duration-200 flex flex-col justify-between overflow-hidden">
      {/* Video Preview Header Simulation */}
      <div className="relative aspect-video w-full bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 flex flex-col justify-between p-4 overflow-hidden">
        {/* Subtle decorative mesh overlay */}
        <div className="absolute inset-0 bg-radial-gradient opacity-30 pointer-events-none" />

        {/* Top Badges */}
        <div className="relative z-10 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-[11px] font-bold text-white border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            30s Verified Ad
          </span>

          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-400 text-amber-950 text-xs font-black shadow-sm ring-1 ring-amber-300">
            +{formatETB(reward)} <span className="font-amharic text-[10px]">ጉርሻ</span>
          </span>
        </div>

        {/* Centered Play Prompt */}
        <div className="relative z-10 flex items-center justify-center my-auto">
          <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-white text-lg shadow-md group-hover:scale-110 group-hover:bg-emerald-500 transition-all duration-200">
            ▶
          </div>
        </div>

        {/* Bottom Metadata Bar */}
        <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-300">
          <span className="truncate max-w-[150px] font-medium text-slate-200">
            Sponsored Brand
          </span>
          <span className="bg-emerald-900/60 backdrop-blur-sm px-2 py-0.5 rounded text-[10px] font-semibold text-emerald-300 border border-emerald-500/20">
            15s Quiz
          </span>
        </div>
      </div>

      {/* Card Content & Action */}
      <div className="p-5 flex flex-col flex-1 justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-100">
              {status}
            </span>
            <span className="text-xs text-gray-400">
              Pool: {formatETB(remainingBudget)}
            </span>
          </div>

          <h3 className="font-bold text-base text-gray-900 line-clamp-2 leading-snug group-hover:text-emerald-700 transition-colors">
            {campaign.title}
          </h3>

          <p className="text-xs text-gray-500 mt-1 line-clamp-1">
            Complete the full 30s ad without scrubbing to unlock the reward quiz.
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <Button
            onClick={() => onWatch?.(campaign)}
            className="w-full font-bold shadow-xs hover:shadow-md"
            size="md"
          >
            <span>Watch & Earn</span>
            <span className="text-emerald-200 font-normal">+{formatETB(reward)}</span>
            <span>&rarr;</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
