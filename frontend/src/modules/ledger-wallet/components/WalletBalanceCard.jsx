import React from 'react';
import { formatETB } from '@/shared/utils';
import { Button } from '@/shared/ui';

export default function WalletBalanceCard({ balance = 0, threshold = 100, onOpenCashout }) {
  const progress = Math.min(100, (balance / threshold) * 100);
  const isEligible = balance >= threshold;

  return (
    <div className="relative rounded-3xl border border-emerald-100 bg-gradient-to-br from-white via-slate-50/50 to-emerald-50/30 p-6 sm:p-8 shadow-sm overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
              Double-Entry Financial Ledger
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
              Verified
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <h2 className="text-3xl sm:text-4xl font-black text-gray-950 tracking-tight">
              {formatETB(balance)}
            </h2>
            <span className="text-xs font-semibold text-gray-400 font-amharic">የተጠራቀመ ጉርሻ</span>
          </div>

          <p className="text-xs text-gray-500 mt-1">
            Supported cashout destinations: <strong className="text-gray-700">ቴሌብር Telebirr</strong>, <strong className="text-gray-700">CBE Birr</strong>, and <strong className="text-gray-700">Airtime</strong>.
          </p>
        </div>

        {onOpenCashout && (
          <div>
            <Button
              variant={isEligible ? 'primary' : 'secondary'}
              size="lg"
              onClick={onOpenCashout}
              disabled={!isEligible}
              className={`font-bold shadow-sm ${!isEligible ? 'opacity-70 cursor-not-allowed' : 'shadow-emerald-600/20'}`}
            >
              {isEligible ? (
                <>
                  <span>💸 Disburse Cashout (ETB)</span>
                  <span>&rarr;</span>
                </>
              ) : (
                <span>Need {formatETB(threshold - balance)} more to Cashout</span>
              )}
            </Button>
          </div>
        )}
      </div>

      {/* 100 ETB Gate Progress Bar */}
      <div className="relative z-10 mt-6 pt-5 border-t border-slate-100">
        <div className="flex justify-between text-xs font-semibold mb-2">
          <span className="text-gray-600 flex items-center gap-1.5">
            <span>🎯</span> Cashout Gate Threshold ({threshold} ETB)
          </span>
          <span className={isEligible ? 'text-emerald-700 font-bold' : 'text-amber-700'}>
            {isEligible ? '✓ Eligible for Cashout!' : `${Math.round(progress)}% of goal`}
          </span>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden p-0.5 border border-slate-200">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              isEligible
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                : 'bg-gradient-to-r from-amber-400 to-amber-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
