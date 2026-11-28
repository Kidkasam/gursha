import React, { useState, useEffect } from 'react';
import { Button, IconClock, IconCheck, IconAlertCircle, IconShieldCheck } from '@/shared/ui';
import { useCountdownTimer } from '../hooks/useCountdownTimer';

/**
 * Shared Layer3 obsidian attention verification quiz step card.
 * Used both inline inside the Quest Drawer and inside TimedQuizModal.
 */
export default function AttentionQuizCard({
  isActive = true,
  question,
  onSubmit,
  onExpired,
  submitting = false,
}) {
  const [selected, setSelected] = useState('');
  const { secondsRemaining, isExpired, progressPercent, reset } = useCountdownTimer(15, isActive);

  useEffect(() => {
    if (isActive) {
      setSelected('');
      reset();
    }
  }, [isActive, reset]);

  useEffect(() => {
    if (isExpired && isActive) {
      onExpired?.();
    }
  }, [isExpired, isActive, onExpired]);

  const handleSubmit = () => {
    if (!selected || isExpired || submitting) return;
    onSubmit(selected);
  };

  const getTimerBadgeClass = () => {
    if (secondsRemaining > 7) return 'text-emerald-300 bg-emerald-500/15 border-emerald-500/35';
    if (secondsRemaining > 3) return 'text-amber-300 bg-amber-500/15 border-amber-500/35';
    return 'text-red-300 bg-red-500/20 border-red-500/45 animate-pulse';
  };

  const options = question?.options || [];

  return (
    <div className="flex flex-col gap-5">
      {/* Urgent Timer Header */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="text-slate-400 font-semibold flex items-center gap-1.5">
            <IconClock className="w-3.5 h-3.5 text-emerald-400" />
            <span>Answer within 15s to verify attention:</span>
          </span>
          <div
            className={`px-2.5 py-1 rounded-full font-mono font-black text-xs border flex items-center gap-1 ${getTimerBadgeClass()}`}
          >
            <span>{secondsRemaining}s</span>
          </div>
        </div>

        {/* Animated Countdown Progress Bar */}
        <div className="w-full h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-1000 ease-linear rounded-full ${
              secondsRemaining > 7
                ? 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]'
                : secondsRemaining > 3
                ? 'bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]'
                : 'bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Question Prompt Box */}
      <div className="p-4 bg-[#080a0f] rounded-2xl border border-white/[0.08] space-y-1.5">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
          <IconShieldCheck className="w-3 h-3" /> Proof of Attention Recall
        </span>
        <p className="text-sm sm:text-base font-bold text-white leading-snug">
          {question?.question_text || 'Did you watch this video attentively?'}
        </p>
      </div>

      {/* Options Selection List */}
      <div className="flex flex-col gap-2.5">
        {options.map((opt, idx) => {
          const isSelected = selected === opt;
          return (
            <button
              key={idx}
              type="button"
              disabled={isExpired || submitting}
              onClick={() => setSelected(opt)}
              className={`p-3.5 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between group ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-500/15 text-white ring-1 ring-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.12)]'
                  : 'border-white/[0.07] bg-[#0e121b] hover:border-white/[0.16] hover:bg-[#141926] text-slate-200'
              } ${isExpired ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black transition-colors ${
                    isSelected
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-white/[0.06] text-slate-400 group-hover:text-white'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </span>
              <span
                className={`w-5 h-5 rounded-full border flex items-center justify-center text-[10px] transition-all ${
                  isSelected
                    ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                    : 'border-white/20'
                }`}
              >
                {isSelected && <IconCheck className="w-3 h-3 stroke-[3]" />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Expiration Alert */}
      {isExpired && (
        <div className="p-3 bg-red-950/50 border border-red-500/30 rounded-2xl text-xs text-red-300 flex items-center gap-2 font-medium">
          <IconAlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>Time expired! Attention check failed. Watch the stream again to claim your reward.</span>
        </div>
      )}

      {/* Submission Actions */}
      <div className="pt-1">
        <Button
          onClick={handleSubmit}
          disabled={!selected || isExpired || submitting}
          loading={submitting}
          className="w-full justify-center py-3 text-sm font-black bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-2xl shadow-lg shadow-emerald-500/20"
        >
          {submitting ? 'Verifying Attention...' : 'Confirm & Claim ETB Reward →'}
        </Button>
      </div>
    </div>
  );
}
