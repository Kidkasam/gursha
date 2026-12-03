import React from 'react';
import { formatETB } from '@/shared/utils';
import { useTranslation } from '@/shared/i18n';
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
  const { t, lang } = useTranslation();
  const numBalance = Number(balance) || 0;
  const progress = Math.min(100, (numBalance / threshold) * 100);
  const isEligible = numBalance >= threshold;

  return (
    <SpotlightCard
      glowColor="emerald"
      className="p-6 sm:p-7 bg-[#111113] border border-white/[0.08] rounded-xl h-full"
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
            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono uppercase tracking-[0.14em] text-slate-400">
              <span>{t('wallet.vaultCardEyebrow')}</span>
              <span className="text-slate-600">/</span>
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <IconShieldCheck className="w-3.5 h-3.5" />
                <span>{t('wallet.doubleEntryProtected')}</span>
              </span>
            </div>

            <span className="text-[11px] font-bold text-amber-300/90 font-amharic">
              {lang === 'am' ? 'የተጠራቀመ ጉርሻ' : 'Verified ETB Vault'}
            </span>
          </div>

          <div className="flex items-center gap-4 pt-1">
            <div className="w-11 h-11 rounded-lg bg-[#09090b] border border-white/[0.1] flex items-center justify-center text-emerald-400 shrink-0">
              <IconCoins className="w-5 h-5" />
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-bold text-white tracking-tight font-mono tabular-nums">
              <SpinningCounter
                value={numBalance}
                decimals={2}
                suffix={` ${t('common.etb')}`}
                replayKey={replayKey}
              />
            </h2>
          </div>

          <p className="pt-2 border-t border-white/[0.06] text-[11px] font-mono text-slate-400 tracking-wide">
            {t('wallet.railsLine')}
          </p>
        </div>

        {/* Bottom Progress & Cashout Action Bar */}
        <div className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 space-y-2 min-w-0">
            <div className="flex justify-between items-center text-xs gap-2">
              <span className="text-slate-400 font-medium flex items-center gap-1.5">
                <span>{t('wallet.cashoutGate')}</span>
                <span className="text-white font-mono tabular-nums bg-white/[0.06] px-1.5 py-0.5 rounded text-[11px] font-bold">
                  <SubtleCounter value={Math.round(progress)} decimals={0} suffix="%" />
                </span>
              </span>
              <span className="font-mono font-bold text-amber-300 tabular-nums text-[11px] sm:text-xs">
                {formatETB(numBalance)} / {formatETB(threshold)}
              </span>
            </div>

            <div className="w-full bg-[#09090b] rounded-full h-2 overflow-hidden border border-white/[0.07]">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  isEligible ? 'bg-emerald-500' : 'bg-zinc-300'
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
              className={`whitespace-nowrap shrink-0 font-bold text-xs px-5 py-2.5 rounded-lg transition-colors ${
                isEligible
                  ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  : 'bg-[#09090b] text-zinc-400 border border-white/[0.08] cursor-not-allowed opacity-75'
              }`}
            >
              {isEligible
                ? t('feed.withdrawNow')
                : t('wallet.needMore', { amount: formatETB(threshold - numBalance) })}
            </Button>
          )}
        </div>
      </div>
    </SpotlightCard>
  );
}
