import React from 'react';
import { Button, IconSparkles, SpinningCounter, ConfettiBurst, SuccessCheck } from '@/shared/ui';

export default function RewardCelebration({
  amount = 2.5,
  sessionId,
  onContinue,
  onViewWallet,
}) {
  return (
    <div className="relative flex flex-col items-center justify-center p-8 bg-gradient-to-b from-emerald-950/50 via-[#0e121b] to-[#0e121b] rounded-3xl border border-emerald-500/35 shadow-2xl text-center animate-scale-in max-w-lg mx-auto overflow-visible">
      {/* Ethiopian Obsidian Confetti Burst */}
      <ConfettiBurst />

      {/* Ambient radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 w-56 h-56 rounded-full bg-emerald-500/20 blur-3xl"
      />

      {/* transitions.dev 10-success-check Animated Path-Drawn Badge */}
      <div className="relative mb-5 z-10">
        <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center shadow-[0_0_40px_rgba(16,185,129,0.45)]">
          <SuccessCheck active={true} className="w-10 h-10" />
        </div>
        <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-[#0e121b] border border-amber-500/40 flex items-center justify-center shadow-lg">
          <IconSparkles className="w-4 h-4 text-amber-400" />
        </div>
      </div>

      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 bg-emerald-500/15 border border-emerald-500/30 px-3 py-1 rounded-full mb-2 z-10">
        Quest Completed
      </span>

      <h3 className="text-2xl font-black text-white tracking-tight z-10">
        Attention Verified!
      </h3>
      <p className="text-xs text-slate-400 mt-1 max-w-xs font-medium z-10">
        You completed the video stream and passed the anti-cheat verification check.
      </p>

      {/* 3D Spinning Counter Reward Display */}
      <div className="my-6 px-8 py-4 bg-[#080a0f] rounded-2xl border border-emerald-500/30 shadow-inner flex flex-col items-center z-10 w-full max-w-xs">
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
          Reward Credited to Ledger
        </span>
        <span className="text-3xl sm:text-4xl font-black text-amber-300 font-mono tabular-nums mt-1 tracking-tight">
          <SpinningCounter value={Number(amount) || 0} decimals={2} prefix="+" suffix=" ETB" />
        </span>
      </div>

      <div className="text-[11px] text-slate-400 font-mono mb-6 bg-white/[0.03] px-3.5 py-1.5 rounded-xl border border-white/[0.06] z-10">
        Ref: ad_reward_session_{sessionId || 'complete'}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 w-full z-10">
        <Button
          variant="secondary"
          onClick={onViewWallet}
          className="flex-1 justify-center py-3 text-xs font-bold bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.08] text-slate-200 rounded-xl"
        >
          Open Cashout Shop
        </Button>
        <Button
          onClick={onContinue}
          className="flex-1 justify-center py-3 text-xs font-black bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-xl shadow-lg shadow-emerald-500/25"
        >
          Next Quest →
        </Button>
      </div>
    </div>
  );
}
