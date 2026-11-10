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
    <div className="max-w-xl mx-auto p-6 bg-white border border-slate-200/90 rounded-3xl shadow-sm space-y-6 animate-fade-in">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center mx-auto shadow-sm shadow-emerald-500/20">
          <IconSparkles className="w-6 h-6 text-white" />
        </div>
        <div className="inline-block px-2.5 py-0.5 bg-emerald-50 text-emerald-800 text-[11px] font-bold rounded-full uppercase tracking-wider">
          Market Feedback • Optional
        </div>
        <h3 className="text-xl font-black text-gray-950 tracking-tight">
          {survey?.question || `How likely are you to recommend ${campaignTitle || 'this brand'}?`}
        </h3>
        <p className="text-xs text-gray-500 max-w-sm mx-auto">
          Help the advertiser tailor upcoming promotions in Ethiopia with quick 1-tap sentiment.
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
              className={`p-3.5 rounded-xl border text-left text-sm font-medium transition-all flex items-center justify-between group ${
                isSelected
                  ? 'border-emerald-600 bg-emerald-50/70 text-emerald-950 shadow-xs ring-1 ring-emerald-600/30'
                  : 'border-slate-200 hover:border-slate-300 text-gray-800 hover:bg-slate-50/60'
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                    isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
                <span>{opt}</span>
              </span>
              <span className={`transition-opacity ${isSelected ? 'opacity-100 text-emerald-600' : 'opacity-0'}`}>
                <IconCheck className="w-4 h-4 text-emerald-600" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 pt-2">
        {onSkip && (
          <Button
            type="button"
            variant="secondary"
            className="flex-1 text-xs"
            disabled={submitting}
            onClick={onSkip}
          >
            Skip Feedback
          </Button>
        )}
        <Button
          type="button"
          className="flex-1 text-xs font-bold"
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
