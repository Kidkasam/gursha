import React, { useState } from 'react';
import { Button, Spinner, IconCheck, IconSparkles } from '@/shared/ui';
import { useTranslation } from '@/shared/i18n';

export default function MarketSurveyStep({ survey, campaignTitle, onSubmit, onSkip, submitting = false }) {
  const { t, lang } = useTranslation();
  const [selected, setSelected] = useState('');
  const [optedIn, setOptedIn] = useState(false);

  const handleFormSubmit = (e) => {
    e?.preventDefault();
    if (selected && !submitting) {
      onSubmit(selected, optedIn);
    }
  };

  return (
    <div className="max-w-xl mx-auto p-6 bg-[#111113] border border-white/[0.08] rounded-xl shadow-2xl space-y-6 animate-fade-in">
      <div className="text-center space-y-2">
        <div className="w-11 h-11 rounded-lg bg-[#09090b] border border-emerald-500/35 text-emerald-400 flex items-center justify-center mx-auto">
          <IconSparkles className="w-5 h-5" />
        </div>
        <div className="font-mono text-[11px] uppercase tracking-[0.16em] text-emerald-400">
          {t('quest.surveyKicker')}
        </div>
        <h3 className="font-display text-lg sm:text-xl font-bold text-white tracking-tight">
          {survey?.question ||
            (lang === 'am'
              ? `${campaignTitle || 'ይህን ብራንድ'} ለሌሎች ምን ያህል ይመክራሉ?`
              : `How likely are you to recommend ${campaignTitle || 'this brand'}?`)}
        </h3>
        <p className="text-xs text-zinc-400 max-w-sm mx-auto">
          {t('quest.surveySub')}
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
              className={`p-3.5 rounded-lg border text-left text-sm font-medium transition-all flex items-center justify-between group ${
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

      <label className="flex items-start gap-2.5 p-3 rounded-lg bg-[#080a0f] border border-white/[0.07] cursor-pointer select-none">
        <input
          type="checkbox"
          checked={optedIn}
          disabled={submitting}
          onChange={(e) => setOptedIn(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-zinc-600 bg-zinc-900 text-emerald-500 focus:ring-emerald-500/40"
        />
        <span className="text-xs text-zinc-300 leading-relaxed">
          {t('quest.surveyOptInLabel')}
        </span>
      </label>

      <div className="flex items-center gap-3 pt-1">
        {onSkip && (
          <Button
            type="button"
            variant="secondary"
            className="flex-1 text-xs bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.08] text-slate-300 rounded-lg"
            disabled={submitting}
            onClick={onSkip}
          >
            {t('quest.skipFeedback')}
          </Button>
        )}
        <Button
          type="button"
          className="flex-1 text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
          disabled={!selected || submitting}
          onClick={handleFormSubmit}
        >
          {submitting ? (
            <span className="flex items-center justify-center gap-2">
              <Spinner size="sm" /> {t('common.loading')}
            </span>
          ) : (
            t('quest.completeClaim')
          )}
        </Button>
      </div>
    </div>
  );
}
