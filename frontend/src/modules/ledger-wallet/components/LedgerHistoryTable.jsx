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
    <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
      {/* Table Header & Filter Bar */}
      <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Immutable Financial Ledger</h3>
          <p className="text-[11px] text-slate-500">Double-entry audit trail of verified attention rewards and disbursements</p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200/70 text-xs">
          {[
            { id: 'all', label: 'All' },
            { id: 'credit', label: 'Rewards' },
            { id: 'debit', label: 'Withdrawals' },
            { id: 'refund', label: 'Refunds' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilterType(tab.id)}
              className={`px-2.5 py-1 rounded-lg font-medium transition-all text-[11px] ${
                filterType === tab.id
                  ? 'bg-white text-slate-900 font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filteredTransactions.length === 0 ? (
        <div className="text-center py-14 px-4 space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-base mx-auto">
            📄
          </div>
          <h4 className="text-xs font-bold text-slate-800">No transactions found</h4>
          <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
            {filterType === 'all'
              ? 'Watch sponsored ads on the feed to start accumulating verified ETB in your ledger.'
              : `No transactions match the selected filter "${filterType}".`}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-xs">
            <thead className="bg-slate-50/70 text-left font-bold text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-3">Date & Time</th>
                <th className="px-6 py-3">Reference / Tx ID</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3 text-right">Amount</th>
                <th className="px-6 py-3 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredTransactions.map((tx) => {
                const isCredit = tx.type?.includes('CREDIT') || tx.amount > 0;
                const isCopied = copiedId === tx.id;
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5 whitespace-nowrap text-slate-500 font-medium">
                      {formatDate(tx.created_at)}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <span>{tx.reference}</span>
                        <button
                          type="button"
                          onClick={() => handleCopyReference(tx.reference, tx.id)}
                          title="Copy reference ID"
                          className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700 transition"
                        >
                          {isCopied ? (
                            <IconCheck className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <IconCopy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={getBadgeVariant(tx.type, tx.amount)}>
                        {getReadableType(tx.type, tx.reference)}
                      </Badge>
                    </td>
                    <td className={`px-6 py-3.5 text-right font-bold whitespace-nowrap ${
                      isCredit ? 'text-emerald-600' : 'text-slate-800'
                    }`}>
                      {isCredit ? `+${formatETB(tx.amount)}` : `-${formatETB(tx.amount)}`}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-slate-600 whitespace-nowrap">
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
