import React from 'react';
import { Button } from '@/shared/ui';
import { formatETB } from '@/shared/utils';
import PayoutStatusBadge from './PayoutStatusBadge';

export default function AdminPayoutQueueTable({ queue = [], onApprove, onReject }) {
  return (
    <div className="rounded-xl border bg-white overflow-hidden shadow-sm">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
          <tr>
            <th className="px-6 py-3">ID</th>
            <th className="px-6 py-3">Account</th>
            <th className="px-6 py-3">Method</th>
            <th className="px-6 py-3">Amount</th>
            <th className="px-6 py-3">Status</th>
            <th className="px-6 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {queue.map((req) => (
            <tr key={req.id}>
              <td className="px-6 py-4">{req.id}</td>
              <td className="px-6 py-4">{req.account_number}</td>
              <td className="px-6 py-4 uppercase text-xs font-semibold">{req.method}</td>
              <td className="px-6 py-4 font-medium">{formatETB(req.amount)}</td>
              <td className="px-6 py-4"><PayoutStatusBadge status={req.status} /></td>
              <td className="px-6 py-4 text-right flex gap-2 justify-end">
                <Button variant="primary" onClick={() => onApprove(req.id)}>Approve</Button>
                <Button variant="danger" onClick={() => onReject(req.id)}>Reject</Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
