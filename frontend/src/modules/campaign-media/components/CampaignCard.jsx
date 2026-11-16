import React from 'react';
import { formatETB } from '@/shared/utils';
import { IconPlay, IconShieldCheck, IconClock, IconSparkles } from '@/shared/ui';

export default function CampaignCard({ campaign, onWatch }) {
  if (!campaign) return null;

  const reward = Number(campaign.reward_per_view ?? campaign.reward_amount ?? 2.50);
  const duration = Number(campaign.duration_seconds || 30);
  const remainingBudget = Number(campaign.remaining_budget ?? campaign.budget ?? 0);

  return (
    <div className="group rounded-3xl border border-slate-800/90 bg-slate-900/90 hover:bg-slate-900 hover:border-emerald-500/50 shadow-lg hover:shadow-xl hover:shadow-emerald-950/40 transition-all duration-200 flex flex-col justify-between overflow-hidden relative">
      {/* Top Banner & Video Thumbnail Aspect Box */}
      <div
        onClick={() => onWatch?.(campaign)}
        className="relative aspect-video w-full bg-slate-950 flex flex-col justify-between p-3.5 overflow-hidden cursor-pointer select-none"
      >
        {/* Subtle dark gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-slate-950/80 pointer-events-none" />

        {/* Floating Top Badges */}
        <div className="relative z-10 flex items-center justify-between">
          {/* Duration Pill */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md text-[10px] font-bold text-slate-200 border border-white/10">
            <IconClock className="w-3 h-3 text-emerald-400" />
            <span>{duration}s Video</span>
          </span>

          {/* High-Contrast Freecash-Style Glowing Reward Badge */}
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-xs font-black shadow-md shadow-amber-500/30">
            <span>🪙</span>
            <span>+{formatETB(reward)}</span>
          </span>
        </div>

        {/* Centered Play Button with Hover Zoom & Glow */}
        <div className="relative z-10 flex items-center justify-center my-auto">
          <div className="w-12 h-12 rounded-full bg-slate-900/80 backdrop-blur-md border border-white/20 flex items-center justify-center text-white text-base group-hover:scale-110 group-hover:bg-emerald-600 group-hover:border-emerald-400 transition-all duration-200 shadow-md">
            <IconPlay className="w-5 h-5 text-white ml-0.5 fill-current" />
          </div>
        </div>

        {/* Bottom Metadata Badges */}
        <div className="relative z-10 flex items-center justify-between text-[10px] text-slate-300 font-medium">
          <span className="flex items-center gap-1 text-emerald-400">
            <IconShieldCheck className="w-3.5 h-3.5" />
            <span>15s Attention Check</span>
          </span>
          <span className="font-mono text-slate-400">
            Pool: {formatETB(remainingBudget)}
          </span>
        </div>
      </div>

      {/* Card Content & Action Button */}
      <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span className="uppercase tracking-wider font-bold text-emerald-400 flex items-center gap-1">
              <IconSparkles className="w-3 h-3" /> Verified Offer
            </span>
            <span className="font-mono text-slate-400">Campaign #{campaign.id}</span>
          </div>

          <h3 className="font-black text-sm text-white line-clamp-2 leading-snug group-hover:text-emerald-400 transition-colors">
            {campaign.title}
          </h3>

          <p className="text-[11px] text-slate-400 line-clamp-1">
            Watch with full attention to unlock your {formatETB(reward)} reward.
          </p>
        </div>

        {/* Freecash-Style High-Impact Action Button */}
        <button
          type="button"
          onClick={() => onWatch?.(campaign)}
          className="w-full py-2.5 px-4 rounded-xl font-black text-xs sm:text-sm bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-950/50 flex items-center justify-between transition-all group-hover:scale-[1.02] active:scale-[0.98]"
        >
          <span className="flex items-center gap-1.5">
            <span>Watch & Earn</span>
          </span>
          <span className="font-mono font-bold text-amber-300">
            +{formatETB(reward)} &rarr;
          </span>
        </button>
      </div>
    </div>
  );
}
