import React from 'react';
import { formatETB } from '@/shared/utils';
import {
  Button,
  SpotlightCard,
  SpinningCounter,
  SubtleCounter,
  IconShieldCheck,
  IconCoins,
} from '@/shared/ui';

export default function WalletBalanceCard({
  balance = 0,
  threshold = 100,
  replayKey = 0,
  onOpenCashout,
}) {
  const numBalance = Number(balance) || 0;
  const progress = Math.min(100, (numBalance / threshold) * 100);
  const isEligible = numBalance >= threshold;

  return (
    <SpotlightCard
      glowColor="emerald"
      className="p-6 sm:p-7 bg-gradient-to-br from-[#0e121b] via-[#0e1520] to-[#080a0f] shadow-2xl h-full"
    >
      {/* Metallic sheen & ambient vault aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-emerald-500/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-white/[0.02] via-transparent to-amber-500/[0.03]"
      />

      <div className="relative z-10 flex flex-col justify-between h-full gap-4">
        {/* Top Balance Header */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Verified Obsidian Vault
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
                <IconShieldCheck className="w-3 h-3" />
                <span>Double-Entry Protected</span>
              </span>
            </div>

            <span className="text-[11px] font-bold text-amber-300/90 font-amharic">
              የተጠራቀመ ጉርሻ
            </span>
          </div>

          <div className="flex items-center gap-4 pt-1">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 flex items-center justify-center text-slate-950 shadow-[0_0_24px_rgba(245,158,11,0.35)] shrink-0">
              <IconCoins className="w-6 h-6 stroke-[2.2]" />
            </div>
            <h2 className="text-4xl sm:text-5xl font-black text-white tracking-tight font-mono tabular-nums">
              <SpinningCounter
                value={numBalance}
                decimals={2}
                suffix=" ETB"
                replayKey={replayKey}
              />
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-slate-400">
            <span className="px-2.5 py-1 rounded-lg bg-[#080a0f]/70 border border-white/[0.06] font-medium text-amber-300">
              ቴሌብር Telebirr
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#080a0f]/70 border border-white/[0.06] font-medium text-purple-300">
              CBE Birr
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#080a0f]/70 border border-white/[0.06] font-medium text-emerald-300">
              Ethio Airtime
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-[#080a0f]/70 border border-white/[0.06] font-mono text-slate-300">
              0% Fee · Instant T+0
            </span>
          </div>
        </div>

        {/* Bottom Progress & Cashout Action Bar */}
        <div className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 space-y-2 min-w-0">
            <div className="flex justify-between items-center text-xs gap-2">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <span>Cashout Gate</span>
                <span className="text-white font-mono tabular-nums bg-white/[0.06] px-1.5 py-0.5 rounded text-[11px] font-bold">
                  <SubtleCounter value={Math.round(progress)} decimals={0} suffix="%" />
                </span>
              </span>
              <span className="font-mono font-bold text-amber-300 tabular-nums text-[11px] sm:text-xs">
                {formatETB(numBalance)} / {formatETB(threshold)}
              </span>
            </div>

            <div className="w-full bg-[#080a0f] rounded-full h-2.5 overflow-hidden border border-white/[0.07] p-0.5">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isEligible
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_14px_rgba(16,185,129,0.55)]'
                    : 'bg-gradient-to-r from-emerald-500 via-amber-400 to-yellow-300'
                }`}
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {onOpenCashout && (
            <Button
              variant={isEligible ? 'primary' : 'secondary'}
              size="md"
              onClick={onOpenCashout}
              disabled={!isEligible}
              className={`whitespace-nowrap shrink-0 font-black text-xs px-5 py-2.5 rounded-xl transition-all ${
                isEligible
                  ? 'bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.3)]'
                  : 'bg-white/[0.05] text-slate-400 border-white/[0.08] cursor-not-allowed opacity-75'
              }`}
            >
              {isEligible ? 'Withdraw Now →' : `Need ${formatETB(threshold - numBalance)} more`}
            </Button>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}
