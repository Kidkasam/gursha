import React from 'react';
import { useWallet } from '../hooks/useWallet';
import { formatETB } from '@/shared/utils';

export default function LiveBalanceBadge() {
  const { balance } = useWallet();

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold">
      <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
      <span>{formatETB(balance)}</span>
    </div>
  );
}
