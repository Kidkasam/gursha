import React, { useState, useEffect } from 'react';
import { Modal, Button, IconClock, IconCheck, IconAlertCircle } from '@/shared/ui';
import { useCountdownTimer } from '../hooks/useCountdownTimer';

export default function TimedQuizModal({
  isOpen,
  question,
  onSubmit,
  onExpired,
  submitting = false,
}) {
  const [selected, setSelected] = useState('');
  const { secondsRemaining, isExpired, progressPercent, reset } = useCountdownTimer(15, isOpen);

  // Reset state whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setSelected('');
      reset();
    }
  }, [isOpen, reset]);

  // Handle countdown expiration
  useEffect(() => {
    if (isExpired && isOpen) {
      onExpired?.();
    }
  }, [isExpired, isOpen, onExpired]);

  const handleSubmit = () => {
    if (!selected || isExpired || submitting) return;
    onSubmit(selected);
  };

  // Dynamic urgency color classes
  const getTimerColorClass = () => {
    if (secondsRemaining > 7) return 'text-emerald-600 bg-emerald-50 border-emerald-200';
    if (secondsRemaining > 3) return 'text-amber-600 bg-amber-50 border-amber-200';
    return 'text-red-600 bg-red-50 border-red-300 animate-pulse';
  };

  const options = question?.options || [];

  return (
    <Modal
      isOpen={isOpen}
      title="Quick Attention Verification"
      onClose={() => {}}
      showCloseButton={false}
    >
      <div className="flex flex-col gap-5 py-1">
        {/* Urgent Timer Header */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="text-gray-500 font-medium flex items-center gap-1.5">
              <IconClock className="w-3.5 h-3.5 text-slate-500" />
              <span>Answer before timeout:</span>
            </span>
            <div
              className={`px-2.5 py-1 rounded-full font-mono font-bold text-sm border flex items-center gap-1 ${getTimerColorClass()}`}
            >
              <span>{secondsRemaining}s</span>
            </div>
          </div>

          {/* Animated Countdown Progress Bar */}
          <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-1000 ease-linear rounded-full ${
                secondsRemaining > 7
                  ? 'bg-emerald-500'
                  : secondsRemaining > 3
                  ? 'bg-amber-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Question Text */}
        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
          <p className="text-sm font-semibold text-gray-900 leading-snug">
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
                className={`p-3.5 rounded-xl border text-left text-sm font-medium transition flex items-center justify-between ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 ring-2 ring-emerald-500/20 shadow-sm'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-800'
                } ${isExpired ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                <span>{opt}</span>
                <span
                  className={`w-4 h-4 rounded-full border flex items-center justify-center text-[10px] ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-gray-300'
                  }`}
                >
                  {isSelected && <IconCheck className="w-2.5 h-2.5" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Expiration Alert */}
        {isExpired && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-center gap-1.5 font-medium">
            <IconAlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>Time expired! Attention check failed. You must watch the video again to earn rewards.</span>
          </div>
        )}

        {/* Submission Actions */}
        <div className="pt-2">
          <Button
            onClick={handleSubmit}
            disabled={!selected || isExpired || submitting}
            className="w-full justify-center py-2.5 text-sm font-bold shadow-md"
          >
            {submitting ? 'Verifying Attention...' : 'Confirm & Claim Reward'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
