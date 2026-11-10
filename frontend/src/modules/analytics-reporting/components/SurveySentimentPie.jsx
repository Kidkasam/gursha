import React from 'react';

export default function SurveySentimentPie({ sentiment = {} }) {
  const entries = Object.entries(sentiment || {});

  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <h4 className="font-semibold text-gray-900 mb-2">Market Research Sentiment</h4>
      {entries.length === 0 ? (
        <div className="py-4 text-center text-xs text-gray-400">
          No survey feedback recorded yet.
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {entries.map(([k, v]) => (
            <div key={k} className="flex justify-between text-sm">
              <span className="text-gray-600">{k}</span>
              <span className="font-semibold text-gray-900">{v}%</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
