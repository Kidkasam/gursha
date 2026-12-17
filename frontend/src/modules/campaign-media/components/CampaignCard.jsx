import React from 'react';
import { formatETB } from '@/shared/utils';
import { useTranslation } from '@/shared/i18n';
import {
  SpotlightCard,
  IconPlay,
  IconShieldCheck,
  IconClock,
  IconSparkles,
} from '@/shared/ui';

export default function CampaignCard({ campaign, onWatch }) {
  const { t, lang } = useTranslation();
  if (!campaign) return null;

  const reward = Number(campaign.reward_per_view ?? campaign.reward_amount ?? 2.5);
  const duration = Number(campaign.duration_seconds || 30);
  const remainingBudget = Number(campaign.remaining_budget ?? campaign.budget ?? 0);
  const totalBudget = Number(campaign.total_budget ?? campaign.budget ?? remainingBudget) || 1;
  const poolRatio = Math.min(100, Math.max(8, Math.round((remainingBudget / totalBudget) * 100)));

  return (
    <SpotlightCard
      glowColor="emerald"
      className="group flex flex-col justify-between"
    >
      <div className="flex flex-col justify-between h-full">
        {/* Top 16:9 Editorial Media Viewport */}
        <div
          onClick={() => onWatch?.(campaign)}
          className="relative aspect-video w-full bg-[#09090b] flex flex-col justify-between p-4 overflow-hidden cursor-pointer select-none border-b border-white/[0.06]"
        >
          {/* Subtle cinema gradient scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-black/25 to-emerald-950/15 pointer-events-none" />

          {/* Clean Typographic Top Telemetry Bar (zero floating pills) */}
          <div className="relative z-10 flex items-center justify-between gap-2 text-[11px] font-mono">
            <span className="inline-flex items-center gap-1.5 text-zinc-200 tracking-wide">
              <IconClock className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('feed.streamSeconds', { sec: String(duration).padStart(2, '0') })}</span>
            </span>

            <span className="text-amber-300 font-bold tabular-nums">
              +{formatETB(reward)}
            </span>
          </div>

          {/* Centered Architectural Play Mark */}
          <div className="relative z-10 flex items-center justify-center my-auto">
            <div className="w-11 h-11 rounded-lg bg-[#09090b]/85 border border-white/[0.18] flex items-center justify-center text-white group-hover:scale-105 group-hover:bg-emerald-500 group-hover:text-slate-950 group-hover:border-emerald-400 transition-all duration-200">
              <IconPlay className="w-4 h-4 ml-0.5 fill-current" />
            </div>
          </div>

          {/* Bottom Metadata & Escrow Micro-Bar */}
          <div className="relative z-10 space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="flex items-center gap-1 text-emerald-400">
                <IconShieldCheck className="w-3.5 h-3.5" />
                <span>{t('feed.recallCheckLabel')}</span>
              </span>
              <span className="text-zinc-400">
                {t('feed.poolLabel', { amount: formatETB(remainingBudget) })}
              </span>
            </div>
            <div className="w-full h-1 rounded-full bg-white/[0.07] overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 opacity-85"
                style={{ width: `${poolRatio}%` }}
              />
            </div>
          </div>
        </div>

        {/* Bottom Card Metadata & CTA */}
        <div className="p-4 sm:p-5 flex flex-col flex-1 justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[10px] font-mono">
              <span className="uppercase tracking-[0.14em] text-emerald-400 flex items-center gap-1.5">
                <IconSparkles className="w-3 h-3" />{' '}
                {t('feed.verifiedQuest', lang === 'am' ? 'የተረጋገጠ ማስታወቂያ' : 'Verified Quest')}
              </span>
              <span className="text-zinc-500">#{campaign.id}</span>
            </div>

            <h3 className="font-display font-bold text-sm sm:text-base text-white line-clamp-2 leading-snug group-hover:text-emerald-300 transition-colors">
              {campaign.title}
            </h3>

            <p className="text-[11px] text-zinc-400 line-clamp-1">
              {t('feed.cardSub')}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onWatch?.(campaign)}
            className="w-full py-2.5 px-4 rounded-lg font-bold text-xs bg-[#09090b] hover:bg-emerald-500 text-zinc-200 hover:text-slate-950 border border-white/[0.09] hover:border-emerald-400 flex items-center justify-between transition-all duration-200 active:scale-[0.99]"
          >
            <span>{t('feed.startQuest')}</span>
            <span className="font-mono font-bold text-amber-300 group-hover:text-inherit transition-colors">
              +{formatETB(reward)} &rarr;
            </span>
          </button>
        </div>
      </div>
    </SpotlightCard>
  );
}
