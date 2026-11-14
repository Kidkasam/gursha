import React from 'react';
import { formatETB } from '@/shared/utils';
import { Button } from '@/shared/ui';

export default function WalletBalanceCard({ balance = 0, threshold = 100, onOpenCashout }) {
  const numBalance = Number(balance) || 0;
  const progress = Math.min(100, (numBalance / threshold) * 100);
  const isEligible = numBalance >= threshold;

  return (
    <div className="relative rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Verified Wallet Balance
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200/60">
              Double-Entry Protected
            </span>
          </div>

          <div className="flex items-baseline gap-2.5">
            <h2 className="text-3xl sm:text-4xl font-black text-slate-950 tracking-tight">
              {formatETB(balance)}
            </h2>
            <span className="text-xs font-semibold text-slate-400 font-amharic">የተጠራቀመ ጉርሻ</span>
          </div>

          <p className="text-xs text-slate-500">
            Instant payouts to <strong className="text-slate-800">ቴሌብር Telebirr</strong>, <strong className="text-slate-800">CBE Birr</strong>, and <strong className="text-slate-800">Airtime</strong>.
          </p>
        </div>

        {onOpenCashout && (
          <div>
            <Button
              variant={isEligible ? 'primary' : 'secondary'}
              size="lg"
              onClick={onOpenCashout}
              disabled={!isEligible}
              className={`font-bold ${!isEligible ? 'opacity-60 cursor-not-allowed' : 'shadow-sm shadow-emerald-600/20'}`}
            >
              {isEligible ? (
                <>
                  <span>💸 Withdraw Cashout</span>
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
      <div className="mt-6 pt-5 border-t border-slate-100">
        <div className="flex justify-between items-center text-xs mb-2">
          <span className="text-slate-500 font-medium">
            Cashout Gate Progress: <strong className="text-slate-800">{Math.round(progress)}%</strong>
          </span>
          <span className="font-semibold text-slate-700">
            {formatETB(balance)} / {formatETB(threshold)}
          </span>
        </div>

        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isEligible ? 'bg-emerald-500' : 'bg-gradient-to-r from-emerald-500 to-amber-500'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
