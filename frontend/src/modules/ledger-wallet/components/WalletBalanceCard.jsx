import React from 'react';
import { formatETB } from '@/shared/utils';

export default function WalletBalanceCard({ balance = 0, threshold = 100 }) {
  const progress = Math.min(100, (balance / threshold) * 100);

  return (
    <div className="rounded-2xl border bg-white p-6 shadow-sm">
      <span className="text-sm font-medium text-gray-500">Available Balance</span>
      <h2 className="text-3xl font-extrabold text-gray-900 mt-1">{formatETB(balance)}</h2>
      
      <div className="mt-4">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Cashout Threshold</span>
          <span>{formatETB(threshold)}</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
          <div
            className="bg-emerald-600 h-2.5 rounded-full transition-all duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
