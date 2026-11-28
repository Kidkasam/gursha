import React from 'react';
import { formatETB } from '@/shared/utils';
import {
  SpotlightCard,
  IconPlay,
  IconShieldCheck,
  IconClock,
  IconSparkles,
} from '@/shared/ui';

export default function CampaignCard({ campaign, onWatch }) {
  if (!campaign) return null;

  const reward = Number(campaign.reward_per_view ?? campaign.reward_amount ?? 2.5);
  const duration = Number(campaign.duration_seconds || 30);
  const remainingBudget = Number(campaign.remaining_budget ?? campaign.budget ?? 0);
  const totalBudget = Number(campaign.total_budget ?? campaign.budget ?? remainingBudget) || 1;
  const poolRatio = Math.min(100, Math.max(8, Math.round((remainingBudget / totalBudget) * 100)));

  return (
    <SpotlightCard
      glowColor="emerald"
      className="group shadow-xl hover:shadow-2xl hover:shadow-emerald-950/30 flex flex-col justify-between"
    >
      <div className="flex flex-col justify-between h-full">
        {/* Top 16:9 Bento Media Box */}
        <div
          onClick={() => onWatch?.(campaign)}
          className="relative aspect-video w-full bg-[#080a0f] flex flex-col justify-between p-3.5 overflow-hidden cursor-pointer select-none border-b border-white/[0.06]"
        >
          {/* Ambient radial aura inside thumbnail */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#080a0f] via-[#0e121b]/40 to-emerald-950/20 pointer-events-none" />
          <div className="absolute -bottom-8 left-1/2 -translate-x-1/2 w-48 h-24 bg-emerald-500/15 rounded-full blur-2xl group-hover:bg-emerald-500/25 transition-colors pointer-events-none" />

          {/* Top Floating Pills: Duration (Left) & Reward Anchor (Right) */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#080a0f]/80 backdrop-blur-md text-[10px] font-bold text-slate-200 border border-white/[0.1]">
              <IconClock className="w-3 h-3 text-emerald-400" />
              <span>{duration}s Stream</span>
            </span>

            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-slate-950 text-xs font-black shadow-[0_0_20px_rgba(245,158,11,0.35)]">
              <span>+{formatETB(reward)}</span>
            </span>
          </div>

          {/* Centered Frosted Play Orb */}
          <div className="relative z-10 flex items-center justify-center my-auto">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.08] backdrop-blur-md border border-white/20 flex items-center justify-center text-white group-hover:scale-110 group-hover:bg-emerald-500 group-hover:text-slate-950 group-hover:border-emerald-400 group-hover:shadow-[0_0_28px_rgba(16,185,129,0.5)] transition-all duration-200">
              <IconPlay className="w-5 h-5 ml-0.5 fill-current" />
            </div>
          </div>

          {/* Bottom Metadata & Escrow Micro-Bar */}
          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold">
              <span className="flex items-center gap-1 text-emerald-400">
                <IconShieldCheck className="w-3.5 h-3.5" />
                <span>15s Recall Check</span>
              </span>
              <span className="font-mono text-slate-400">
                Pool: {formatETB(remainingBudget)}
              </span>
            </div>
            <div className="w-full h-1 rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400 opacity-80"
                style={{ width: `${poolRatio}%` }}
              />
            </div>
          </div>
        </div>

        {/* Bottom Card Metadata & CTA */}
        <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="uppercase tracking-wider font-bold text-emerald-400 flex items-center gap-1">
                <IconSparkles className="w-3 h-3" /> Verified Quest
              </span>
              <span className="font-mono text-slate-500">#{campaign.id}</span>
            </div>

            <h3 className="font-black text-sm sm:text-base text-white line-clamp-2 leading-snug group-hover:text-emerald-300 transition-colors">
              {campaign.title}
            </h3>

            <p className="text-[11px] text-slate-400 line-clamp-1">
              Watch stream &amp; pass recall check to unlock instant Birr.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onWatch?.(campaign)}
            className="w-full py-2.5 px-4 rounded-xl font-black text-xs bg-white/[0.05] hover:bg-gradient-to-r hover:from-emerald-500 hover:to-teal-500 text-white hover:text-slate-950 border border-white/[0.09] hover:border-emerald-400 flex items-center justify-between transition-all duration-200 group-hover:border-emerald-500/40 active:scale-[0.98]"
          >
            <span>Start Quest</span>
            <span className="font-mono font-black text-amber-300 group-hover:text-inherit transition-colors">
              +{formatETB(reward)} &rarr;
            </span>
          </button>
        </div>
      </div>
    </SpotlightCard>
  );
}
