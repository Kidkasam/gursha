import React from 'react';
import { formatETB } from '@/shared/utils';
import { Button, IconSparkles, IconShieldCheck } from '@/shared/ui';

export default function WalletBalanceCard({ balance = 0, threshold = 100, onOpenCashout }) {
  const numBalance = Number(balance) || 0;
  const progress = Math.min(100, (numBalance / threshold) * 100);
  const isEligible = numBalance >= threshold;

  return (
    <div className="relative rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-slate-950 p-6 sm:p-8 shadow-xl overflow-hidden">
      {/* Ambient background glow */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 relative z-10">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Verified Wallet Balance
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-500/30">
              Double-Entry Protected
            </span>
          </div>

          <div className="flex items-baseline gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center text-slate-950 text-base font-black shadow-md shadow-amber-500/30">
              🪙
            </div>
            <h2 className="text-3xl sm:text-5xl font-black text-white tracking-tight font-mono">
              {formatETB(balance)}
            </h2>
            <span className="text-xs font-bold text-amber-400 font-amharic">የተጠራቀመ ጉርሻ</span>
          </div>

          <p className="text-xs text-slate-400">
            Instant payouts to <strong className="text-amber-400">ቴሌብር Telebirr</strong>, <strong className="text-purple-400">CBE Birr</strong>, and <strong className="text-emerald-400">Mobile Airtime</strong>.
          </p>
        </div>

        {onOpenCashout && (
          <div className="shrink-0">
            <Button
              variant={isEligible ? 'primary' : 'secondary'}
              size="lg"
              onClick={onOpenCashout}
              disabled={!isEligible}
              className={`font-black text-xs sm:text-sm px-6 py-3.5 rounded-2xl ${
                isEligible
                  ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 hover:from-emerald-500 hover:to-teal-500 text-white shadow-xl shadow-emerald-950/60'
                  : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed opacity-60'
              }`}
            >
              {isEligible ? (
                <div className="flex items-center gap-2">
                  <span>⚡ Withdraw Cashout</span>
                  <span>&rarr;</span>
                </div>
              ) : (
                <span>Need {formatETB(threshold - balance)} more to Cashout</span>
              )}
            </Button>
          </div>
        )}
      </div>

      {/* 100 ETB Freecash-Style Cashout Gate Progress Bar */}
      <div className="mt-6 pt-5 border-t border-slate-800 relative z-10">
        <div className="flex justify-between items-center text-xs mb-2">
          <span className="text-slate-400 font-medium flex items-center gap-1.5">
            <span>Cashout Gate Progress:</span>
            <strong className="text-white font-mono">{Math.round(progress)}%</strong>
          </span>
          <span className="font-mono font-bold text-amber-300">
            {formatETB(balance)} / {formatETB(threshold)}
          </span>
        </div>

        <div className="w-full bg-slate-950 rounded-full h-3 overflow-hidden border border-slate-800 p-0.5 shadow-inner">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isEligible
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 shadow-sm shadow-emerald-500/50'
                : 'bg-gradient-to-r from-emerald-600 via-amber-500 to-amber-400'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
