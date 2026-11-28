import React, { useState } from 'react';
import { Button, Spinner, IconCheck, IconSparkles } from '@/shared/ui';

export default function MarketSurveyStep({ survey, campaignTitle, onSubmit, onSkip, submitting = false }) {
  const [selected, setSelected] = useState('');

  const handleFormSubmit = (e) => {
    e?.preventDefault();
    if (selected && !submitting) {
      onSubmit(selected);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 bg-[#0e121b] border border-white/[0.08] rounded-3xl shadow-2xl space-y-6 animate-fade-in">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/25">
          <IconSparkles className="w-6 h-6" />
        </div>
        <div className="inline-block px-3 py-0.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold rounded-full uppercase tracking-wider">
          Market Feedback • Optional
        </div>
        <h3 className="text-lg sm:text-xl font-black text-white tracking-tight">
          {survey?.question || `How likely are you to recommend ${campaignTitle || 'this brand'}?`}
        </h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Help Ethiopian advertisers shape upcoming promotions with quick 1-tap sentiment.
        </p>
      </div>

      <div className="flex flex-col gap-2.5">
        {survey?.options?.map((opt, idx) => {
          const isSelected = selected === opt;
          return (
            <button
              key={opt}
              type="button"
              disabled={submitting}
              onClick={() => setSelected(opt)}
              className={`p-3.5 rounded-2xl border text-left text-sm font-medium transition-all flex items-center justify-between group ${
                isSelected
                  ? 'border-emerald-500 bg-emerald-500/15 text-white shadow-[0_0_20px_rgba(16,185,129,0.12)] ring-1 ring-emerald-500/40'
                  : 'border-white/[0.07] bg-[#080a0f] hover:border-white/[0.16] hover:bg-[#141926] text-slate-200'
              }`}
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
              <span className={`transition-opacity ${isSelected ? 'opacity-100 text-emerald-400' : 'opacity-0'}`}>
                <IconCheck className="w-4 h-4 stroke-[3]" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 pt-1">
        {onSkip && (
          <Button
            type="button"
            variant="secondary"
            className="flex-1 text-xs bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.08] text-slate-300 rounded-xl"
            disabled={submitting}
            onClick={onSkip}
          >
            Skip Feedback
          </Button>
        )}
        <Button
          type="button"
          className="flex-1 text-xs font-black bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 rounded-xl shadow-lg shadow-emerald-500/20"
          disabled={!selected || submitting}
          onClick={handleFormSubmit}
        >
          {submitting ? (
            <span className="flex items-center justify-center gap-2">
              <Spinner size="sm" /> Submitting...
            </span>
          ) : (
            'Complete & Claim Reward →'
          )}
        </Button>
      </div>
    </div>
  );
}
