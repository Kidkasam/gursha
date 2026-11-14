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
      showToast(err.message || `Failed to approve payout #${id}`, 'error');
    }
  };

  const handleReject = async (id, reason) => {
    try {
      await rejectRequest(id, reason);
      showToast(`Payout #${id} rejected and refunded to viewer wallet.`, 'info');
    } catch (err) {
      showToast(err.message || `Failed to reject payout #${id}`, 'error');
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Disbursement Operations
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
              100 ETB Gate
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-950 tracking-tight">
            Disbursement Queue Management
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review and execute outgoing Telebirr, CBE Birr, and Airtime transactions with atomic double-entry balance locks.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchQueue(statusFilter)}
          loading={loading}
          disabled={loading}
        >
          ↻ Refresh Queue
        </Button>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl border border-amber-200/90 bg-amber-50/50 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
            Pending Queue
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-amber-950">{metrics.pendingCount}</span>
            <span className="text-sm font-bold text-amber-800 font-mono">
              {formatETB(metrics.pendingAmount)}
            </span>
          </div>
          <p className="text-[10px] text-amber-700">Awaiting disbursement approval</p>
        </div>

        <div className="p-4 rounded-2xl border border-emerald-200/90 bg-emerald-50/50 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
            Completed Disbursements
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-emerald-950">{metrics.completedCount}</span>
            <span className="text-sm font-bold text-emerald-800 font-mono">
              {formatETB(metrics.completedAmount)}
            </span>
          </div>
          <p className="text-[10px] text-emerald-700">Settled to external payment gateways</p>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200/90 bg-white shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Current Filter View
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-slate-950">{queue.length}</span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 uppercase">
              {statusFilter}
            </span>
          </div>
          <p className="text-[10px] text-slate-400">Total items in active view</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex border-b border-slate-200 gap-2 overflow-x-auto">
        {filterTabs.map((tab) => {
          const isActive = statusFilter === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`pb-2.5 px-3 text-xs font-semibold whitespace-nowrap transition-colors border-b-2 ${
                isActive
                  ? 'border-emerald-600 text-emerald-700 font-bold'
                  : 'border-transparent text-slate-500 hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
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
