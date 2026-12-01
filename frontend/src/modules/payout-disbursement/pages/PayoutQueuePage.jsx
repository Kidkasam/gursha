import React from 'react';
import AdminPayoutQueueTable from '../components/AdminPayoutQueueTable';
import { usePayoutQueue } from '../hooks/usePayoutQueue';
import { useToast } from '@/shared/hooks';
import { formatETB } from '@/shared/utils';
import {
  Button,
  SlidingTabs,
  KpiSparklineCard,
  IconClock,
  IconCheck,
  IconZap,
  IconRefresh,
} from '@/shared/ui';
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
    { id: WithdrawalStatus.COMPLETED, label: 'Disbursed' },
    { id: WithdrawalStatus.REJECTED, label: 'Rejected' },
    { id: 'all', label: 'All History' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 mb-1">
            Disbursement Operations · 100 ETB Gate
          </p>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            Disbursement Queue Management
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Review and settle outgoing Telebirr, CBE Birr, and Airtime requests with double-entry ledger locks.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => fetchQueue(statusFilter)}
          loading={loading}
          disabled={loading}
          className="bg-[#111113] border-white/[0.08] text-zinc-200 hover:text-white hover:bg-[#18181b] rounded-lg"
        >
          <IconRefresh className="w-3.5 h-3.5" />
          <span>Refresh Queue</span>
        </Button>
      </div>

      {/* Apex-style Sparkline Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiSparklineCard
          label="Pending Queue"
          value={formatETB(metrics.pendingAmount)}
          deltaText={`${metrics.pendingCount} requests`}
          subtext="awaiting payout settlement"
          tone="amber"
          icon={<IconClock className="w-4 h-4" />}
          series={[18, 22, 20, 28, 26, 32, 30, Math.max(12, metrics.pendingCount * 10 + 15)]}
        />

        <KpiSparklineCard
          label="Disbursed Total"
          value={formatETB(metrics.completedAmount)}
          deltaText={`${metrics.completedCount} settled`}
          subtext="completed domestic rails"
          tone="emerald"
          icon={<IconCheck className="w-4 h-4" />}
          series={[12, 18, 24, 30, 42, 49, 60, Math.max(20, metrics.completedCount * 12 + 30)]}
        />

        <KpiSparklineCard
          label="Active Filter Records"
          value={String(queue.length)}
          deltaText={String(statusFilter).toUpperCase()}
          subtext="filtered queue view"
          tone="cyan"
          icon={<IconZap className="w-4 h-4" />}
          series={[15, 25, 22, 34, 38, 44, 48, Math.max(10, queue.length * 8 + 18)]}
        />
      </div>

      {/* Segmented Filter Strip */}
      <div className="flex items-center justify-between gap-3">
        <SlidingTabs
          tabs={filterTabs}
          activeId={statusFilter}
          onChange={setStatusFilter}
        />
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/30 text-rose-300 text-xs flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => fetchQueue(statusFilter)}
            className="text-xs font-bold underline hover:no-underline ml-4"
          >
            Retry
          </button>
        </div>
      )}

      {/* Searchable Disbursement Table */}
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
