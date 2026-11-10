import React from 'react';
import { formatETB, formatDate } from '@/shared/utils';
import { Badge } from '@/shared/ui';

export default function LedgerHistoryTable({ transactions = [] }) {
  const getBadgeVariant = (type, amount) => {
    if (type?.includes('CREDIT') || amount > 0) return 'success';
    if (type?.includes('REFUND')) return 'info';
    return 'default';
  };

  const getReadableType = (type) => {
    if (type === 'credit_reward' || type === 'CREDIT_REWARD') return 'Ad Reward';
    if (type === 'debit_withdrawal' || type === 'DEBIT_WITHDRAWAL') return 'Cashout Withdrawal';
    if (type?.includes('refund') || type?.includes('REFUND')) return 'Refund';
    return type || 'Transaction';
  };

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-sm text-slate-900">Immutable Ledger History</h3>
          <p className="text-[11px] text-slate-500">Double-entry audit trail of credits and payouts</p>
        </div>
        <span className="text-[11px] font-mono text-slate-400">
          {transactions.length} records
        </span>
      </div>

      {transactions.length === 0 ? (
        <div className="text-center py-12 px-4 space-y-2">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-lg mx-auto">
            📄
          </div>
          <h4 className="text-xs font-bold text-slate-800">No ledger transactions yet</h4>
          <p className="text-[11px] text-slate-500 max-w-xs mx-auto">
            Watch sponsored ads on the feed to start accumulating verified ETB in your wallet.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-100 text-xs">
            <thead className="bg-slate-50/70 text-left font-bold text-slate-500 uppercase tracking-wider text-[10px]">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Reference</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3 text-right">Amount</th>
                <th className="px-6 py-3 text-right">Balance After</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {transactions.map((tx) => {
                const isCredit = tx.type?.includes('CREDIT') || tx.amount > 0;
                return (
                  <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5 whitespace-nowrap text-slate-500 font-medium">
                      {formatDate(tx.created_at)}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-600">
                      {tx.reference}
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={getBadgeVariant(tx.type, tx.amount)}>
                        {getReadableType(tx.type)}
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
