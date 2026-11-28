import React from 'react';
import { useWallet } from '../hooks/useWallet';
import { SubtleCounter, IconCoins, IconZap } from '@/shared/ui';
import { Link } from 'react-router-dom';

export default function LiveBalanceBadge() {
  const { balance } = useWallet();

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {/* Live Animated Coin Balance Pill */}
      <Link
        to="/wallet"
        title="View Ledger & Cashout"
        className="group flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0e121b] hover:bg-[#141926] border border-white/[0.08] hover:border-amber-500/40 text-slate-100 text-xs sm:text-sm font-semibold shadow-inner transition-all duration-150 active:scale-95"
      >
        <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-amber-500 via-amber-400 to-yellow-300 flex items-center justify-center text-slate-950 shadow-xs shadow-amber-500/40 group-hover:scale-110 transition-transform">
          <IconCoins className="w-3 h-3 stroke-[2.4]" />
        </div>

        <SubtleCounter
          value={balance}
          decimals={2}
          suffix=" ETB"
          className="font-mono tabular-nums font-black text-white tracking-tight group-hover:text-amber-300 transition-colors"
        />
      </Link>

      {/* Quick Cashout Direct Pill Button */}
      <Link
        to="/wallet"
        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black shadow-md shadow-emerald-500/20 transition-all active:scale-95"
      >
        <IconZap className="w-3.5 h-3.5 stroke-[2.4]" />
        <span>Cashout</span>
      </Link>
    </div>
  );
}
