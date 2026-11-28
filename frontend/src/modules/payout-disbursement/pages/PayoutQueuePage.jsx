import React from 'react';
import AdminPayoutQueueTable from '../components/AdminPayoutQueueTable';
import { usePayoutQueue } from '../hooks/usePayoutQueue';
import { useToast } from '@/shared/hooks';
import { formatETB } from '@/shared/utils';
import { Button, SpotlightCard, SlidingTabs } from '@/shared/ui';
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
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Disbursement Operations
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/15 text-emerald-300 border border-emerald-500/25">
              100 ETB Gate
            </span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Disbursement Queue Management
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Review and execute outgoing Telebirr, CBE Birr, and Airtime transactions with atomic double-entry balance locks.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchQueue(statusFilter)}
          loading={loading}
          disabled={loading}
          className="bg-[#0e121b] border-white/[0.08] text-slate-300 hover:text-white hover:bg-[#141926]"
        >
          ↻ Refresh Queue
        </Button>
      </div>

      {/* Metrics Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <SpotlightCard glowColor="amber" className="p-5 bg-gradient-to-br from-amber-500/[0.08] via-[#0e121b] to-[#080a0f] space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Pending Queue
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white font-mono">{metrics.pendingCount}</span>
            <span className="text-sm font-black text-amber-300 font-mono">
              {formatETB(metrics.pendingAmount)}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Awaiting disbursement approval</p>
        </SpotlightCard>

        <SpotlightCard glowColor="emerald" className="p-5 bg-gradient-to-br from-emerald-500/[0.08] via-[#0e121b] to-[#080a0f] space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
            Completed Disbursements
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white font-mono">{metrics.completedCount}</span>
            <span className="text-sm font-black text-emerald-300 font-mono">
              {formatETB(metrics.completedAmount)}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Settled to external payment gateways</p>
        </SpotlightCard>

        <SpotlightCard glowColor="none" className="p-5 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Current Filter View
          </span>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-2xl font-black text-white font-mono">{queue.length}</span>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-white/[0.07] text-slate-300 uppercase">
              {statusFilter}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">Total items in active view</p>
        </SpotlightCard>
      </div>

      {/* Sliding Filter Tabs */}
      <div className="pt-1">
        <SlidingTabs
          tabs={filterTabs}
          activeId={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 rounded-2xl bg-red-950/50 border border-red-500/30 text-red-300 text-xs flex items-center justify-between">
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
