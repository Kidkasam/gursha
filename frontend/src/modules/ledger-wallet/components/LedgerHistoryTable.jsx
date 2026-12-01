import React, { useState } from 'react';
import { formatETB, formatDate } from '@/shared/utils';
import {
  SlidingTabs,
  StatusPill,
  IconSwap,
  IconCopy,
  IconCheck,
  IconWallet,
  IconSearch,
} from '@/shared/ui';

export default function LedgerHistoryTable({ transactions = [] }) {
  const [copiedId, setCopiedId] = useState(null);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'credit' | 'debit' | 'refund'
  const [searchQuery, setSearchQuery] = useState('');

  const txList = Array.isArray(transactions)
    ? transactions
    : Array.isArray(transactions?.data)
    ? transactions.data
    : [];

  const handleCopyReference = (ref, id) => {
    navigator.clipboard?.writeText(ref);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 2000);
  };

  const filteredTransactions = txList.filter((tx) => {
    if (filterType === 'credit') {
      if (!(tx.type?.includes('CREDIT') || tx.amount > 0)) return false;
    } else if (filterType === 'debit') {
      if (
        !(
          tx.type?.includes('DEBIT') ||
          (tx.type?.includes('WITHDRAWAL') && !tx.type?.includes('REFUND'))
        )
      ) {
        return false;
      }
    } else if (filterType === 'refund') {
      if (!(tx.type?.includes('REFUND') || tx.reference?.startsWith('REF-'))) return false;
    }

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      String(tx.reference || '')
        .toLowerCase()
        .includes(q) ||
      String(tx.type || '')
        .toLowerCase()
        .includes(q)
    );
  });

  const getReadableType = (type, ref = '') => {
    if (ref.startsWith('REF-') || type?.includes('REFUND') || type?.includes('refund')) {
      return 'Refund Reversal';
    }
    if (type === 'credit_reward' || type === 'CREDIT_REWARD') return 'Ad Reward';
    if (type === 'debit_withdrawal' || type === 'DEBIT_WITHDRAWAL') return 'Cashout Withdrawal';
    return type || 'Transaction';
  };

  const filterTabs = [
    { id: 'all', label: 'All' },
    { id: 'credit', label: 'Rewards' },
    { id: 'debit', label: 'Withdrawals' },
    { id: 'refund', label: 'Refunds' },
  ];

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
      {/* Header + Search + Segmented Filter Tabs */}
      <div className="px-5 py-4 border-b border-white/[0.07] space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-white tracking-tight">
              Immutable Financial Ledger
            </h3>
            <p className="text-xs text-zinc-400">
              Double-entry audit trail of verified attention rewards and disbursements
            </p>
          </div>

          <SlidingTabs
            tabs={filterTabs}
            activeId={filterType}
            onChange={setFilterType}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
              <IconSearch className="w-3.5 h-3.5" />
            </span>
            <input
              type="text"
              placeholder="Search reference or entry type..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#09090b] border border-white/[0.08] focus:border-emerald-500/50 focus:outline-none text-white placeholder-zinc-500 transition-colors"
            />
          </div>
          <span className="text-xs font-mono text-zinc-500">
            {filteredTransactions.length} {filteredTransactions.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
      </div>

      {filteredTransactions.length === 0 ? (
        <div className="text-center py-14 px-4 space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#09090b] text-zinc-400 border border-white/[0.07] flex items-center justify-center mx-auto">
            <IconWallet className="w-5 h-5" />
          </div>
          <h4 className="text-xs font-bold text-white">No transactions found</h4>
          <p className="text-[11px] text-zinc-400 max-w-xs mx-auto">
            {filterType === 'all' && !searchQuery
              ? 'Watch sponsored ads on the feed to start accumulating verified ETB in your ledger.'
              : 'No ledger entries match the current filter criteria.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.06] text-xs">
            <thead className="bg-[#09090b] text-left font-mono font-semibold text-zinc-400 uppercase tracking-[0.14em] text-[10px]">
              <tr>
                <th className="px-5 py-3">Date &amp; Time</th>
                <th className="px-5 py-3">Reference / Tx ID</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
              {filteredTransactions.map((tx) => {
                const isCredit = tx.type?.includes('CREDIT') || tx.amount > 0;
                const isCopied = copiedId === tx.id;
                return (
                  <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-3.5 whitespace-nowrap text-zinc-400 font-mono text-[11px] tabular-nums">
                      {formatDate(tx.created_at)}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-zinc-300">
                      <div className="flex items-center gap-2">
                        <span>{tx.reference}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyReference(tx.reference, tx.id)}
                          title={isCopied ? 'Copied!' : 'Copy reference ID'}
                          className="p-1.5 rounded-md hover:bg-white/[0.08] text-zinc-400 hover:text-white transition"
                        >
                          <IconSwap
                            state={isCopied ? 'b' : 'a'}
                            iconA={<IconCopy className="w-3.5 h-3.5" />}
                            iconB={<IconCheck className="w-3.5 h-3.5 text-emerald-400" />}
                          />
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusPill
                        status={getReadableType(tx.type, tx.reference)}
                        tone={isCredit ? 'emerald' : 'amber'}
                      />
                    </td>
                    <td
                      className={`px-5 py-3.5 text-right font-bold font-mono tabular-nums whitespace-nowrap ${
                        isCredit ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {isCredit ? `+${formatETB(tx.amount)}` : `-${formatETB(tx.amount)}`}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums text-zinc-400 whitespace-nowrap">
                      {tx.balance_after ? formatETB(tx.balance_after) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
