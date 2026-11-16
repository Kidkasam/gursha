import React from 'react';
import { useWallet } from '../hooks/useWallet';
import { formatETB } from '@/shared/utils';
import { Link } from 'react-router-dom';

export default function LiveBalanceBadge() {
  const { balance } = useWallet();

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {/* Coin Balance Box */}
      <Link
        to="/wallet"
        title="View Ledger & Cashout"
        className="group flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-850 border border-slate-800 hover:border-amber-500/40 text-slate-100 text-xs sm:text-sm font-semibold shadow-inner transition-all duration-150 active:scale-95"
      >
        {/* Glowing Gold Coin Icon */}
        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-300 flex items-center justify-center text-slate-950 text-[10px] font-black shadow-xs shadow-amber-500/40 group-hover:scale-110 transition-transform">
          🪙
        </div>

        {/* Live Balance Amount */}
        <span className="font-mono font-black text-white tracking-tight group-hover:text-amber-300 transition-colors">
          {formatETB(balance)}
        </span>

        {/* Subtle Pulse Dot */}
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse ml-0.5" />
      </Link>

      {/* Quick Cashout Direct Pill Button */}
      <Link
        to="/wallet"
        className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-black shadow-md shadow-emerald-950/40 border border-emerald-500/30 transition-all active:scale-95"
      >
        <span>⚡</span>
        <span>Cashout</span>
      </Link>
    </div>
  );
}
