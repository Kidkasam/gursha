import React from 'react';
import { useWallet } from '../hooks/useWallet';
import { formatETB } from '@/shared/utils';
import { Link } from 'react-router-dom';

export default function LiveBalanceBadge() {
  const { balance } = useWallet();

  return (
    <Link
      to="/wallet"
      title="View Ledger & Cashout"
      className="group inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-900 text-xs sm:text-sm font-semibold shadow-xs hover:border-slate-300 transition-all duration-150 active:scale-95"
    >
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      <span className="font-extrabold tracking-tight text-slate-950">
        {formatETB(balance)}
      </span>
      <span className="text-[10px] font-bold uppercase text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200/60 font-amharic">
        ጉርሻ
      </span>
    </Link>
  );
}
