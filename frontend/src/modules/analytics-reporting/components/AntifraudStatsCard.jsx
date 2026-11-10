import React from 'react';

export default function AntifraudStatsCard({ blockedSkips = 0, attentionScore = 100 }) {
  const score = Math.min(100, Math.max(0, Number(attentionScore) || 0));

  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <h4 className="font-semibold text-gray-900 mb-1">Attention Integrity</h4>
      <p className="text-2xl font-bold text-emerald-600">{score}%</p>
      <p className="text-xs text-gray-500">{blockedSkips} bot / tab-blur skips prevented</p>
    </div>
  );
}
