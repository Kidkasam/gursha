import React from 'react';
import { Button, IconCheck, IconSparkles } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

export default function RewardCelebration({
  amount = 2.5,
  sessionId,
  onContinue,
  onViewWallet,
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-gradient-to-b from-emerald-50 to-teal-50/40 rounded-3xl border border-emerald-200/80 shadow-lg text-center animate-fade-in max-w-lg mx-auto">
      {/* Animated Success Badge */}
      <div className="relative mb-4">
        <div className="w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 animate-bounce">
          <IconCheck className="w-10 h-10 text-white stroke-[3]" />
        </div>
        <div className="absolute -top-1 -right-1 animate-spin-slow">
          <IconSparkles className="w-6 h-6 text-amber-500" />
        </div>
      </div>

      <h3 className="text-2xl font-black text-emerald-950 tracking-tight">
        Attention Verified!
      </h3>
      <p className="text-xs text-emerald-800 mt-1 max-w-xs font-medium">
        You completed the video and passed the anti-cheat verification quiz.
      </p>

      {/* Reward Amount Display */}
      <div className="my-6 px-6 py-3 bg-white rounded-2xl border border-emerald-200 shadow-sm flex flex-col items-center">
        <span className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
          Reward Credited
        </span>
        <span className="text-3xl font-extrabold text-emerald-600 mt-0.5">
          +{formatETB(amount)}
        </span>
      </div>

      <div className="text-[11px] text-gray-500 font-mono mb-6 bg-emerald-100/50 px-3 py-1.5 rounded-lg border border-emerald-200/60">
        Transaction Reference: ad_reward_session_{sessionId || 'complete'}
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col sm:flex-row gap-3 w-full">
        <Button
          variant="secondary"
          onClick={onViewWallet}
          className="flex-1 justify-center py-2.5 text-xs font-semibold"
        >
          View Wallet Balance
        </Button>
        <Button
          onClick={onContinue}
          className="flex-1 justify-center py-2.5 text-xs font-bold shadow-md shadow-emerald-600/20"
        >
          Watch Next Ad →
        </Button>
      </div>
    </div>
  );
}
