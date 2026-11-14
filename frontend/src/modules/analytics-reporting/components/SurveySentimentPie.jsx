import React from 'react';

export default function SurveySentimentPie({ sentiment = {} }) {
  const entries = Object.entries(sentiment || {});
  const total = entries.reduce((acc, [, v]) => acc + Number(v || 0), 0);

  const getSentimentColor = (key) => {
    const k = key.toLowerCase();
    if (k.includes('favor') || k.includes('yes') || k.includes('likely') || k.includes('pos')) {
      return { bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
    }
    if (k.includes('unfavor') || k.includes('no') || k.includes('unlikely') || k.includes('neg')) {
      return { bar: 'bg-rose-500', badge: 'bg-rose-50 text-rose-800 border-rose-200' };
    }
    return { bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-800 border-amber-200' };
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Market Research
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
            Direct Feedback
          </span>
        </div>
        <h4 className="text-sm font-bold text-slate-900">Audience Sentiment & Intent</h4>
        <p className="text-[11px] text-slate-500">
          Post-stream survey answers from viewers who completed attention verification.
        </p>
      </div>

      <div className="my-4">
        {entries.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400 space-y-1">
            <span className="text-xl block">💬</span>
            <p className="font-semibold text-slate-700">No survey feedback yet</p>
            <p className="text-[11px] text-slate-400">
              Responses will appear here as viewers complete post-ad surveys.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {entries.map(([label, value]) => {
              const val = Number(value || 0);
              const pct = total > 0 ? Math.round((val / total) * 100) : val;
              const colors = getSentimentColor(label);

              return (
                <div key={label} className="space-y-1">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${colors.bar}`} />
                      {label}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-900">{pct}%</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${colors.bar}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
        <span className="text-slate-500">Total Survey Sample</span>
        <span className="font-bold text-slate-900 font-mono">
          {total > 0 ? `${total} verified viewers` : '0 recorded'}
        </span>
      </div>
    </div>
  );
}
