import React from 'react';
import { formatETB } from '@/shared/utils';

export default function RewardCelebration({ amount = 5 }) {
  return (
    <div className="flex flex-col items-center justify-center p-8 bg-emerald-50 rounded-2xl border border-emerald-200">
      <div className="w-16 h-16 rounded-full bg-emerald-500 text-white flex items-center justify-center text-2xl font-bold mb-3 shadow">
        ✓
      </div>
      <h3 className="text-xl font-bold text-emerald-900">Reward Credited!</h3>
      <p className="text-2xl font-extrabold text-emerald-600 my-2">+{formatETB(amount)}</p>
      <p className="text-xs text-emerald-700">Added to your verified ledger balance</p>
    </div>
  );
}
