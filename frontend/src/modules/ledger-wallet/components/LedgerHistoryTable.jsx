import React from 'react';
import { formatETB, formatDate } from '@/shared/utils';
import { Badge } from '@/shared/ui';

export default function LedgerHistoryTable({ transactions = [] }) {
  return (
    <div className="rounded-xl border bg-white overflow-hidden shadow-sm">
      <div className="px-6 py-4 border-b">
        <h3 className="font-semibold text-gray-900">Immutable Ledger History</h3>
      </div>
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
          <tr>
            <th className="px-6 py-3">Date</th>
            <th className="px-6 py-3">Reference</th>
            <th className="px-6 py-3">Type</th>
            <th className="px-6 py-3 text-right">Amount</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {transactions.map((tx) => (
            <tr key={tx.id}>
              <td className="px-6 py-4">{formatDate(tx.created_at)}</td>
              <td className="px-6 py-4 font-mono text-xs">{tx.reference}</td>
              <td className="px-6 py-4">
                <Badge variant={tx.amount > 0 ? 'success' : 'danger'}>{tx.type}</Badge>
              </td>
              <td className="px-6 py-4 text-right font-medium">{formatETB(tx.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
