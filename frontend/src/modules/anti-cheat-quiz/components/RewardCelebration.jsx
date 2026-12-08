import React from 'react';
import { Button, IconSparkles, SpinningCounter, ConfettiBurst, SuccessCheck } from '@/shared/ui';
import { useTranslation } from '@/shared/i18n';

export default function RewardCelebration({
  amount = 2.5,
  sessionId,
  onContinue,
  onViewWallet,
}) {
  const { t } = useTranslation();

  return (
    <div className="relative flex flex-col items-center justify-center p-8 bg-[#111113] rounded-xl border border-emerald-500/30 shadow-2xl text-center animate-scale-in max-w-lg mx-auto overflow-visible">
      {/* Ethiopian Obsidian Confetti Burst */}
      <ConfettiBurst />

      {/* transitions.dev 10-success-check Animated Path-Drawn Badge */}
      <div className="relative mb-5 z-10">
        <div className="w-16 h-16 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center">
          <SuccessCheck active={true} className="w-9 h-9" />
        </div>
      </div>

      <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-400 border-l-2 border-emerald-400 pl-2 mb-2 z-10">
        {t('quest.questCompleted')}
      </span>

      <h3 className="font-display text-2xl font-bold text-white tracking-tight z-10">
        {t('quest.attentionVerified')}
      </h3>
      <p className="text-xs text-zinc-400 mt-1 max-w-xs font-medium z-10">
        {t('quest.celebrationSub')}
      </p>

      {/* 3D Spinning Counter Reward Display */}
      <div className="my-6 px-8 py-4 bg-[#09090b] rounded-lg border border-emerald-500/30 shadow-inner flex flex-col items-center z-10 w-full max-w-xs">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          {t('quest.rewardCreditedLabel')}
        </span>
        <span className="text-3xl sm:text-4xl font-black text-emerald-400 font-mono tabular-nums mt-1 tracking-tight">
          <SpinningCounter value={Number(amount) || 0} decimals={2} prefix="+" suffix={` ${t('common.etb')}`} />
        </span>
      </div>

      <div className="text-[11px] text-slate-400 font-mono mb-6 bg-white/[0.03] px-3.5 py-1.5 rounded-lg border border-white/[0.06] z-10">
        Ref: ad_reward_session_{sessionId || 'complete'}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 w-full z-10">
        <Button
          variant="secondary"
          onClick={onViewWallet}
          className="flex-1 justify-center py-3 text-xs font-bold bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.08] text-slate-200 rounded-lg"
        >
          {t('quest.openCashoutShop')}
        </Button>
        <Button
          onClick={onContinue}
          className="flex-1 justify-center py-3 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
        >
          {t('quest.nextQuest')}
        </Button>
      </div>
    </div>
  );
}
