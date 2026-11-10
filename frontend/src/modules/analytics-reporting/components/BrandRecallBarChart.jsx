import React from 'react';

export default function BrandRecallBarChart({ recallRate = 0 }) {
  const percentage = Math.min(100, Math.max(0, Number(recallRate) || 0));

  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <h4 className="font-semibold text-gray-900 mb-2">Comprehension & Brand Recall</h4>
      <div className="flex items-center gap-4">
        <div className="flex-1 bg-gray-100 h-6 rounded-full overflow-hidden">
          <div
            className="bg-emerald-600 h-full rounded-full transition-all duration-500"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <span className="font-bold text-gray-800">{percentage}%</span>
      </div>
    </div>
  );
}
