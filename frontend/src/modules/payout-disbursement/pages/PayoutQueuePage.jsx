import React from 'react';
import AdminPayoutQueueTable from '../components/AdminPayoutQueueTable';
import { usePayoutQueue } from '../hooks/usePayoutQueue';
import { useToast } from '@/shared/hooks';
import { formatETB } from '@/shared/utils';
import { Button } from '@/shared/ui';
import { WithdrawalStatus } from '../types';

export default function PayoutQueuePage() {
  const {
    queue,
    loading,
    error,
    statusFilter,
    setStatusFilter,
    actionInProgressId,
    fetchQueue,
    approveRequest,
    rejectRequest,
    metrics,
  } = usePayoutQueue(WithdrawalStatus.PENDING);

  const { showToast } = useToast();

  const handleApprove = async (id) => {
    try {
      await approveRequest(id);
      showToast(`Payout #${id} approved and disbursed successfully!`, 'success');
    } catch (err) {
      showToast(err.message || `Failed to approve payout #${id}`, 'danger');
    }
  };

  const handleReject = async (id, reason) => {
    try {
      await rejectRequest(id, reason);
      showToast(`Payout #${id} rejected and refunded to user wallet.`, 'info');
    } catch (err) {
      showToast(err.message || `Failed to reject payout #${id}`, 'danger');
    }
  };

  const filterTabs = [
    { id: WithdrawalStatus.PENDING, label: 'Pending Queue' },
    { id: WithdrawalStatus.PROCESSING, label: 'Processing' },
    { id: WithdrawalStatus.COMPLETED, label: 'Completed' },
    { id: WithdrawalStatus.REJECTED, label: 'Rejected / Refunded' },
    { id: 'all', label: 'All History' },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">
            Disbursement Queue Management
          </h1>
          <p className="text-sm text-gray-500">
            Review and execute outgoing Telebirr, CBE Birr, and Airtime transactions with 100 ETB gate enforcement.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => fetchQueue(statusFilter)}
          loading={loading}
        >
          ↻ Refresh Queue
        </Button>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl border border-amber-200 bg-amber-50/60 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
            Pending Queue
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-amber-950">{metrics.pendingCount}</span>
            <span className="text-sm font-semibold text-amber-800">
              {formatETB(metrics.pendingAmount)}
            </span>
          </div>
          <p className="text-xs text-amber-600 mt-1">Awaiting disbursement approval</p>
        </div>

        <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Completed Disbursements
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-950">{metrics.completedCount}</span>
            <span className="text-sm font-semibold text-emerald-800">
              {formatETB(metrics.completedAmount)}
            </span>
          </div>
          <p className="text-xs text-emerald-600 mt-1">Successfully settled to external gateways</p>
        </div>

        <div className="p-5 rounded-2xl border border-gray-200 bg-white shadow-sm">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
            Current Filter View
          </span>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-2xl font-black text-gray-900">{queue.length}</span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-600 uppercase">
              {statusFilter}
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">Total items in active view</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-gray-200 gap-2 overflow-x-auto">
        {filterTabs.map((tab) => {
          const isActive = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`pb-3 px-3 text-sm font-semibold whitespace-nowrap transition-colors border-b-2 ${
                isActive
                  ? 'border-emerald-600 text-emerald-700'
                  : 'border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            onClick={() => fetchQueue(statusFilter)}
            className="text-xs font-bold underline hover:no-underline ml-4"
          >
            Retry
          </button>
        </div>
      )}

      {/* Queue Table */}
      <AdminPayoutQueueTable
        queue={queue}
        onApprove={handleApprove}
        onReject={handleReject}
        actionLoadingId={actionInProgressId}
        loading={loading}
      />
    </div>
  );
}
