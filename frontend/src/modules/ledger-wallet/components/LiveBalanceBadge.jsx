import React from 'react';
import { useWallet } from '../hooks/useWallet';
import { useTranslation } from '@/shared/i18n';
import { SubtleCounter, IconCoins, IconZap } from '@/shared/ui';
import { Link } from 'react-router-dom';

export default function LiveBalanceBadge() {
  const { balance } = useWallet();
  const { t, lang } = useTranslation();

  return (
    <div className="flex items-center gap-1.5 sm:gap-2">
      {/* Live Balance Readout */}
      <Link
        to="/wallet"
        title={t('wallet.title')}
        className="group flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#111113] hover:bg-[#18181b] border border-white/[0.08] text-zinc-100 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap"
      >
        <IconCoins className="w-3.5 h-3.5 text-emerald-400" />

        <SubtleCounter
          value={balance}
          decimals={2}
          suffix={` ${t('common.etb')}`}
          className="font-mono tabular-nums font-bold text-white tracking-tight"
        />
      </Link>

      {/* Quick Cashout CTA */}
      <Link
        to="/wallet"
        className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors"
      >
        <IconZap className="w-3.5 h-3.5 stroke-[2.2]" />
        <span>{lang === 'am' ? 'ገንዘብ አውጣ' : 'Cashout'}</span>
      </Link>
    </div>
  );
}
