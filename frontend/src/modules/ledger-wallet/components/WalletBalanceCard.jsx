import React from 'react';
import { formatETB } from '@/shared/utils';
import { Button } from '@/shared/ui';

export default function WalletBalanceCard({ balance = 0, threshold = 100, onOpenCashout }) {
  const progress = Math.min(100, (balance / threshold) * 100);
  const isEligible = balance >= threshold;

  return (
    <div className="rounded-2xl border bg-white p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-sm font-medium text-gray-500">Available Balance</span>
          <h2 className="text-3xl font-extrabold text-gray-900 mt-1">{formatETB(balance)}</h2>
        </div>

        {onOpenCashout && (
          <div>
            <Button
              variant="primary"
              size="md"
              onClick={onOpenCashout}
              disabled={!isEligible}
              className={!isEligible ? 'opacity-60 cursor-not-allowed' : ''}
            >
              {isEligible ? 'Request Cashout (ETB)' : `Need ${formatETB(threshold - balance)} more to Cashout`}
            </Button>
          </div>
        )}
      </div>

      <div className="mt-4">
        <div className="flex justify-between text-xs text-gray-500 mb-1">
          <span>Cashout Threshold ({threshold} ETB)</span>
          <span>{Math.round(progress)}% reached</span>
        </div>
        <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
          <div
            className={`h-2.5 rounded-full transition-all duration-500 ${
              isEligible ? 'bg-emerald-600' : 'bg-amber-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
