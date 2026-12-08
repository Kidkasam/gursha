import React, { useState, useEffect } from 'react';
import { Button, IconClock, IconCheck, IconAlertCircle, IconShieldCheck } from '@/shared/ui';
import { useTranslation } from '@/shared/i18n';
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
  const { t, lang } = useTranslation();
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

  const getTimerTextClass = () => {
    if (secondsRemaining > 7) return 'text-emerald-400';
    if (secondsRemaining > 3) return 'text-amber-300';
    return 'text-rose-400 animate-pulse';
  };

  const options = question?.options || [];

  return (
    <div className="flex flex-col gap-5">
      {/* Urgent Timer Header */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-xs">
          <span className="text-zinc-400 font-medium flex items-center gap-1.5">
            <IconClock className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('quest.answerWithin15s')}</span>
          </span>
          <span className={`font-mono font-bold text-sm tabular-nums ${getTimerTextClass()}`}>
            {t('quest.secRemaining', { sec: secondsRemaining })}
          </span>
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
      <div className="p-4 bg-[#09090b] rounded-xl border border-white/[0.08] space-y-1.5">
        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-400">
          <IconShieldCheck className="w-3 h-3" /> {t('quest.recallProof')}
        </span>
        <p className="text-sm sm:text-base font-bold text-white leading-snug">
          {question?.question_text ||
            (lang === 'am' ? 'ይህን ቪዲዮ በጥሞና ተመልክተዋል?' : 'Did you watch this video attentively?')}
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
              className={`p-3.5 rounded-lg border text-left text-sm font-medium transition-all flex items-center justify-between group ${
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
        <div className="p-3 bg-rose-950/50 border border-rose-500/30 rounded-lg text-xs text-rose-300 flex items-center gap-2 font-medium">
          <IconAlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{t('quest.timeExpiredAlert')}</span>
        </div>
      )}

      {/* Submission Actions */}
      <div className="pt-1">
        <Button
          onClick={handleSubmit}
          disabled={!selected || isExpired || submitting}
          loading={submitting}
          className="w-full justify-center py-3 text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
        >
          {submitting ? t('quest.verifyingAttention') : t('quest.confirmReward')}
        </Button>
      </div>
    </div>
  );
}
