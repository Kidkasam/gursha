import React, { useState } from 'react';
import { formatETB, formatDate } from '@/shared/utils';
import { Badge, IconCopy, IconCheck, IconFilter } from '@/shared/ui';

export default function LedgerHistoryTable({ transactions = [] }) {
  const [copiedId, setCopiedId] = useState(null);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'credit' | 'debit' | 'refund'

  const txList = Array.isArray(transactions)
    ? transactions
    : (Array.isArray(transactions?.data) ? transactions.data : []);

  const handleCopyReference = (ref, id) => {
    navigator.clipboard?.writeText(ref);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId((curr) => (curr === id ? null : curr));
    }, 2000);
  };

  const filteredTransactions = txList.filter((tx) => {
    if (filterType === 'credit') {
      return tx.type?.includes('CREDIT') || tx.amount > 0;
    }
    if (filterType === 'debit') {
      return tx.type?.includes('DEBIT') || (tx.type?.includes('WITHDRAWAL') && !tx.type?.includes('REFUND'));
    }
    if (filterType === 'refund') {
      return tx.type?.includes('REFUND') || tx.reference?.startsWith('REF-');
    }
    return true;
  });

  const getBadgeVariant = (type, amount) => {
    if (type?.includes('CREDIT') || amount > 0) return 'success';
    if (type?.includes('REFUND') || type?.startsWith('REF-')) return 'info';
    return 'default';
  };

  const getReadableType = (type, ref = '') => {
    if (ref.startsWith('REF-') || type?.includes('REFUND') || type?.includes('refund')) {
      return 'Refund Reversal';
    }
    if (type === 'credit_reward' || type === 'CREDIT_REWARD') return 'Ad Reward';
    if (type === 'debit_withdrawal' || type === 'DEBIT_WITHDRAWAL') return 'Cashout Withdrawal';
    return type || 'Transaction';
  };

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900/90 overflow-hidden shadow-xl">
      {/* Table Header & Filter Bar */}
      <div className="px-6 py-5 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-black text-sm sm:text-base text-white">Immutable Financial Ledger</h3>
          <p className="text-[11px] text-slate-400">Double-entry audit trail of verified attention rewards and disbursements</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-850 text-xs">
          {[
            { id: 'all', label: 'All' },
            { id: 'credit', label: 'Rewards' },
            { id: 'debit', label: 'Withdrawals' },
            { id: 'refund', label: 'Refunds' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-bold transition-all text-[11px] ${
                filterType === tab.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredTransactions.length === 0 ? (
        <div className="text-center py-16 px-4 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-950 text-slate-500 border border-slate-800 flex items-center justify-center text-lg mx-auto">
            📄
          </div>
          <h4 className="text-xs font-bold text-white">No transactions found</h4>
          <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
            {filterType === 'all'
              ? 'Watch sponsored ads on the feed to start accumulating verified ETB in your ledger.'
              : `No transactions match the selected filter "${filterType}".`}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-800 text-xs">
            <thead className="bg-slate-950/80 text-left font-bold text-slate-400 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-3.5">Date & Time</th>
                <th className="px-6 py-3.5">Reference / Tx ID</th>
                <th className="px-6 py-3.5">Type</th>
                <th className="px-6 py-3.5 text-right">Amount</th>
                <th className="px-6 py-3.5 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-850 text-slate-300">
              {filteredTransactions.map((tx) => {
                const isCredit = tx.type?.includes('CREDIT') || tx.amount > 0;
                const isCopied = copiedId === tx.id;
                return (
                  <tr key={tx.id} className="hover:bg-slate-850/60 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-slate-400 font-mono text-[11px]">
                      {formatDate(tx.created_at)}
                    </td>
                    <td className="px-6 py-4 font-mono text-[11px] text-slate-300">
                      <div className="flex items-center gap-2">
                        <span>{tx.reference}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyReference(tx.reference, tx.id)}
                          title="Copy reference ID"
                          className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-white transition"
                        >
                          {isCopied ? (
                            <IconCheck className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <IconCopy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        isCredit
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                          : 'bg-amber-950 text-amber-300 border border-amber-500/30'
                      }`}>
                        {getReadableType(tx.type, tx.reference)}
                      </span>
                    </td>
                    <td className={`px-6 py-4 text-right font-black font-mono whitespace-nowrap ${
                      isCredit ? 'text-emerald-400' : 'text-amber-400'
                    }`}>
                      {isCredit ? `+${formatETB(tx.amount)}` : `-${formatETB(tx.amount)}`}
                    </td>
                    <td className="px-6 py-4 text-right font-mono text-slate-400 whitespace-nowrap">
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
