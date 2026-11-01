import React from 'react';
import { useWallet } from '../hooks/useWallet';
import { formatETB } from '@/shared/utils';
import { Link } from 'react-router-dom';

export default function LiveBalanceBadge() {
  const { balance } = useWallet();

  return (
    <Link
      to="/wallet"
      title="View Financial Ledger & Cashout"
      className="group relative inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-emerald-50 via-teal-50 to-amber-50/60 border border-emerald-200/80 hover:border-emerald-300 text-emerald-950 text-xs sm:text-sm font-bold shadow-xs hover:shadow-sm transition-all duration-200 active:scale-95"
    >
      <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center text-[10px] text-amber-950 font-black shadow-xs ring-1 ring-amber-300">
        ብር
      </div>
      <div className="flex items-center gap-1.5">
        <span className="font-extrabold tracking-tight text-gray-900 group-hover:text-emerald-700 transition-colors">
          {formatETB(balance)}
        </span>
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      </div>
      <span className="hidden md:inline-block text-[10px] uppercase font-semibold text-emerald-700/80 bg-emerald-100/60 px-1.5 py-0.5 rounded-md">
        ጉርሻ
      </span>
    </Link>
  );
}
