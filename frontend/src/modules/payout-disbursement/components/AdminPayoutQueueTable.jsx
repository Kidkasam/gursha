import React, { useState } from 'react';
import { Button, Modal, TextInput } from '@/shared/ui';
import { formatETB, formatDate } from '@/shared/utils';
import PayoutStatusBadge from './PayoutStatusBadge';
import { WithdrawalStatus, PayoutMethod } from '../types';

export default function AdminPayoutQueueTable({
  queue = [],
  onApprove,
  onReject,
  actionLoadingId = null,
  loading = false,
}) {
  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const handleOpenRejectModal = (item) => {
    setRejectModalItem(item);
    setRejectReason('Rejected by administrator. Ledger balance refunded.');
  };

  const handleConfirmReject = async () => {
    if (!rejectModalItem) return;
    await onReject(rejectModalItem.id, rejectReason.trim());
    setRejectModalItem(null);
    setRejectReason('');
  };

  const qList = Array.isArray(queue)
    ? queue
    : (Array.isArray(queue?.data) ? queue.data : []);

  const filteredQueue = qList.filter((item) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      String(item.id).includes(term) ||
      (item.account_number && item.account_number.toLowerCase().includes(term)) ||
      (item.method && item.method.toLowerCase().includes(term)) ||
      (item.reference && item.reference.toLowerCase().includes(term))
    );
  });

  const getMethodBadge = (method) => {
    switch (method) {
      case PayoutMethod.TELEBIRR:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-amber-100 text-amber-800">Telebirr</span>;
      case PayoutMethod.CBE_BIRR:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-purple-100 text-purple-800">CBE Birr</span>;
      case PayoutMethod.AIRTIME:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-emerald-100 text-emerald-800">Airtime</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-800 uppercase">{method}</span>;
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Search Bar */}
      <div className="flex items-center justify-between gap-4">
        <div className="w-full sm:w-72">
          <TextInput
            placeholder="Search by ID, phone, method..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <span className="text-xs text-gray-500 whitespace-nowrap">
          Showing {filteredQueue.length} {filteredQueue.length === 1 ? 'record' : 'records'}
        </span>
      </div>

      {/* Table Container */}
      <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50/80 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5">ID / Ref</th>
                <th className="px-5 py-3.5">Requested At</th>
                <th className="px-5 py-3.5">Account / Phone</th>
                <th className="px-5 py-3.5">Method</th>
                <th className="px-5 py-3.5">Amount</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {loading && queue.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center text-gray-400">
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                      <span>Loading payout queue...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredQueue.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-5 py-12 text-center text-gray-400">
                    <p className="font-medium text-gray-600">No payout requests found</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {searchTerm ? 'Try adjusting your search criteria' : 'Pending withdrawal requests will appear here'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredQueue.map((req) => {
                  const isPending = req.status === WithdrawalStatus.PENDING;
                  const isProcessing = req.status === WithdrawalStatus.PROCESSING || actionLoadingId === req.id;
                  const isActionDisabled = actionLoadingId !== null;

                  return (
                    <tr key={req.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-4 font-mono text-xs text-gray-600">
                        <span className="font-bold text-gray-900">#{req.id}</span>
                        {req.reference && <div className="text-[10px] text-gray-400 truncate max-w-[120px]">{req.reference}</div>}
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-600 whitespace-nowrap">
                        {formatDate(req.created_at)}
                      </td>
                      <td className="px-5 py-4 font-medium text-gray-900">
                        {req.account_number}
                        {req.user_id && <div className="text-[11px] text-gray-400">User #{req.user_id}</div>}
                      </td>
                      <td className="px-5 py-4">{getMethodBadge(req.method)}</td>
                      <td className="px-5 py-4 font-bold text-gray-900 whitespace-nowrap">
                        {formatETB(req.amount)}
                      </td>
                      <td className="px-5 py-4">
                        <PayoutStatusBadge status={req.status} />
                        {req.failure_reason && (
                          <div className="text-[11px] text-red-500 mt-0.5 line-clamp-1" title={req.failure_reason}>
                            {req.failure_reason}
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        {isPending ? (
                          <div className="flex items-center gap-2 justify-end">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => onApprove(req.id)}
                              loading={actionLoadingId === req.id}
                              disabled={isActionDisabled}
                            >
                              Approve
                            </Button>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleOpenRejectModal(req)}
                              disabled={isActionDisabled}
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400 font-medium">
                            {req.status === WithdrawalStatus.COMPLETED
                              ? 'Disbursed'
                              : req.status === WithdrawalStatus.REJECTED
                              ? 'Refunded'
                              : 'Finalized'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reject Reason Modal */}
      {rejectModalItem && (
        <Modal
          isOpen={true}
          onClose={() => setRejectModalItem(null)}
          title={`Reject Withdrawal #${rejectModalItem.id}`}
        >
          <div className="flex flex-col gap-4">
            <p className="text-sm text-gray-600">
              Rejecting this request will mark it as <span className="font-semibold text-red-600">REJECTED</span> and automatically <span className="font-semibold text-emerald-600">refund {formatETB(rejectModalItem.amount)}</span> back to User #{rejectModalItem.user_id}'s ledger wallet.
            </p>

            <TextInput
              label="Rejection Reason (will be recorded in audit log)"
              placeholder="e.g. Account name mismatch or suspicious activity"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />

            <div className="flex items-center justify-end gap-3 pt-3 border-t">
              <Button variant="outline" onClick={() => setRejectModalItem(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleConfirmReject}
                loading={actionLoadingId === rejectModalItem.id}
              >
                Confirm Reject & Refund
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
