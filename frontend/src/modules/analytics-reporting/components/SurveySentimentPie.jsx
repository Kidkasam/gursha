import React from 'react';

export default function SurveySentimentPie({ sentiment = {} }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <h4 className="font-semibold text-gray-900 mb-2">Market Research Sentiment</h4>
      <div className="flex flex-col gap-2">
        {Object.entries(sentiment).map(([k, v]) => (
          <div key={k} className="flex justify-between text-sm">
            <span className="text-gray-600">{k}</span>
            <span className="font-semibold text-gray-900">{v}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}
