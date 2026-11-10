import React from 'react';
import { formatETB } from '@/shared/utils';
import { Button, IconPlay } from '@/shared/ui';

export default function CampaignCard({ campaign, onWatch }) {
  if (!campaign) return null;

  const reward = campaign.reward_per_view ?? campaign.reward_amount ?? 2.50;
  const duration = campaign.duration_seconds || 30;
  const remainingBudget = campaign.remaining_budget ?? campaign.budget ?? 0;

  return (
    <div className="group rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 shadow-xs hover:shadow-card-hover transition-all duration-200 flex flex-col justify-between overflow-hidden">
      {/* Video Preview Aspect Box */}
      <div
        onClick={() => onWatch?.(campaign)}
        className="relative aspect-video w-full bg-slate-900 flex flex-col justify-between p-3.5 overflow-hidden cursor-pointer"
      >
        {/* Subtle dark gradient background */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-slate-900 pointer-events-none" />

        {/* Top Floating Badges */}
        <div className="relative z-10 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[11px] font-semibold text-slate-200 border border-white/10">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {duration}s Video
          </span>

          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-400 text-amber-950 text-xs font-black shadow-xs">
            +{formatETB(reward)}
          </span>
        </div>

        {/* Centered Play Button */}
        <div className="relative z-10 flex items-center justify-center my-auto">
          <div className="w-11 h-11 rounded-full bg-white/15 backdrop-blur-md border border-white/30 flex items-center justify-center text-white text-base group-hover:scale-110 group-hover:bg-emerald-600 group-hover:border-emerald-500 transition-all duration-200 shadow-sm">
            <IconPlay className="w-5 h-5 text-white ml-0.5" />
          </div>
        </div>

        {/* Bottom Metadata */}
        <div className="relative z-10 flex items-center justify-between text-[11px] text-slate-300">
          <span className="truncate max-w-[160px] text-slate-200 font-medium">
            Attention Verification
          </span>
          <span className="text-[10px] text-slate-400 font-mono">
            Pool: {formatETB(remainingBudget)}
          </span>
        </div>
      </div>

      {/* Card Content & Action */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <h3 className="font-bold text-sm text-slate-900 line-clamp-2 leading-snug group-hover:text-emerald-700 transition-colors">
            {campaign.title}
          </h3>
          <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
            Watch with full focus and pass the 15s recall check to claim your reward.
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100">
          <Button
            onClick={() => onWatch?.(campaign)}
            className="w-full font-bold justify-between text-xs sm:text-sm"
            size="md"
          >
            <span>Watch & Earn</span>
            <span className="text-emerald-200 font-medium">+{formatETB(reward)} &rarr;</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
