import React, { useMemo, useState } from 'react';
import AdminPayoutQueueTable from '../components/AdminPayoutQueueTable';
import { usePayoutQueue } from '../hooks/usePayoutQueue';
import { useToast, useVisibilityPolling } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import { formatETB } from '@/shared/utils';
import {
  Button,
  Modal,
  SlidingTabs,
  KpiSparklineCard,
  TextInput,
  IconClock,
  IconCheck,
  IconZap,
  IconRefresh,
} from '@/shared/ui';
import { WithdrawalStatus } from '../types';

function triggerCsvDownload(filename, csvContent) {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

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
    completeManualRequest,
    exportBatch,
    confirmBatch,
    metrics,
  } = usePayoutQueue(WithdrawalStatus.PENDING);

  const { showToast } = useToast();
  const { t, lang } = useTranslation();

  const [selectedIds, setSelectedIds] = useState([]);
  const [confirmBatchModal, setConfirmBatchModal] = useState(null);
  const [batchGatewayRef, setBatchGatewayRef] = useState('');
  const [batchNote, setBatchNote] = useState('');

  useVisibilityPolling(() => {
    if (actionInProgressId === null) {
      fetchQueue(statusFilter);
    }
  }, 30000);

  const activeBatches = useMemo(() => {
    const map = new Map();
    for (const item of queue) {
      if (item.status === WithdrawalStatus.PROCESSING && item.batch_reference) {
        const current = map.get(item.batch_reference) || { batch_reference: item.batch_reference, count: 0, total: 0 };
        current.count += 1;
        current.total = Math.round((current.total + Number(item.amount || 0)) * 100) / 100;
        map.set(item.batch_reference, current);
      }
    }
    return Array.from(map.values());
  }, [queue]);

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleToggleSelectAllPending = (pendingIds) => {
    const allSelected = pendingIds.length > 0 && pendingIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : pendingIds);
  };

  const handleApprove = async (id) => {
    try {
      await approveRequest(id);
      showToast(
        lang === 'am'
          ? `ክፍያ #${id} ጸድቆ ተከፍሏል!`
          : `Payout #${id} approved and disbursed successfully!`,
        'success'
      );
    } catch (err) {
      showToast(
        err.message || (lang === 'am' ? `ክፍያ #${id}ን ማጽደቅ አልተቻለም` : `Failed to approve payout #${id}`),
        'error'
      );
    }
  };

  const handleManualComplete = async (id, payload) => {
    try {
      await completeManualRequest(id, payload);
      showToast(t('admin.manualPaySuccess', { id }), 'success');
    } catch (err) {
      showToast(err.message || t('admin.manualPayErr'), 'error');
    }
  };

  const handleReject = async (id, reason) => {
    try {
      await rejectRequest(id, reason);
      showToast(
        lang === 'am'
          ? `ክፍያ #${id} ውድቅ ተደርጎ ወደ ተመልካቹ መዝገብ ተመልሷል።`
          : `Payout #${id} rejected and refunded to viewer wallet.`,
        'info'
      );
    } catch (err) {
      showToast(
        err.message || (lang === 'am' ? `ክፍያ #${id}ን ውድቅ ማድረግ አልተቻለም` : `Failed to reject payout #${id}`),
        'error'
      );
    }
  };

  const handleExportBatch = async () => {
    try {
      const payload = selectedIds.length > 0 ? { ids: selectedIds } : {};
      const res = await exportBatch(payload);
      const data = res?.data || res;
      if (data?.csv_content && data?.filename) {
        triggerCsvDownload(data.filename, data.csv_content);
      }
      setSelectedIds([]);
      setStatusFilter(WithdrawalStatus.PROCESSING);
      setConfirmBatchModal({
        batch_reference: data?.batch_reference,
        count: data?.count,
        total_amount: data?.total_amount,
      });
      showToast(
        t('admin.batchExportedToast', {
          count: data?.count || 0,
          batch: data?.batch_reference || '',
        }),
        'success'
      );
    } catch (err) {
      showToast(err.message || t('admin.batchExportErr'), 'error');
    }
  };

  const handleConfirmBatchSubmit = async (e) => {
    e.preventDefault();
    if (!confirmBatchModal?.batch_reference || batchGatewayRef.trim().length < 4) return;
    try {
      await confirmBatch({
        batch_reference: confirmBatchModal.batch_reference,
        gateway_reference: batchGatewayRef.trim(),
        note: batchNote.trim() || undefined,
      });
      showToast(
        t('admin.batchConfirmedToast', { batch: confirmBatchModal.batch_reference }),
        'success'
      );
      setConfirmBatchModal(null);
      setBatchGatewayRef('');
      setBatchNote('');
    } catch (err) {
      showToast(err.message || t('admin.batchConfirmErr'), 'error');
    }
  };

  const filterTabs = [
    { id: WithdrawalStatus.PENDING, label: t('admin.payoutTabPending') },
    { id: WithdrawalStatus.PROCESSING, label: t('admin.payoutTabProcessing') },
    { id: WithdrawalStatus.COMPLETED, label: t('admin.payoutTabDisbursed') },
    { id: WithdrawalStatus.REJECTED, label: t('admin.payoutTabRejected') },
    { id: 'all', label: t('admin.payoutTabAll') },
  ];

  const statusFilterDisplay =
    statusFilter === 'all'
      ? t('common.all')
      : t(
          `admin.payoutTab${
            statusFilter === 'completed'
              ? 'Disbursed'
              : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)
          }`,
          statusFilter.toUpperCase()
        );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400 mb-1">
            {t('admin.payoutsEyebrow')}
          </p>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            {t('admin.payoutsTitle')}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('admin.payoutsSub')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            onClick={handleExportBatch}
            loading={actionInProgressId === 'batch-export'}
            disabled={actionInProgressId !== null || (metrics.pendingCount === 0 && selectedIds.length === 0)}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg"
          >
            <span>
              {selectedIds.length > 0
                ? t('admin.exportSelectedBatchBtn', { count: selectedIds.length })
                : t('admin.exportBatchBtn')}
            </span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => fetchQueue(statusFilter)}
            loading={loading}
            disabled={loading}
            className="bg-[#111113] border-white/[0.08] text-zinc-200 hover:text-white hover:bg-[#18181b] rounded-lg"
          >
            <IconRefresh className="w-3.5 h-3.5" />
            <span>{t('admin.refreshQueue')}</span>
          </Button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiSparklineCard
          label={t('admin.pendingQueue')}
          value={formatETB(metrics.pendingAmount)}
          deltaText={
            lang === 'am' ? `${metrics.pendingCount} ጥያቄዎች` : `${metrics.pendingCount} requests`
          }
          subtext={lang === 'am' ? 'ክፍያ በመጠባበቅ ላይ' : 'awaiting payout settlement'}
          tone="amber"
          icon={<IconClock className="w-4 h-4" />}
          series={[18, 22, 20, 28, 26, 32, 30, Math.max(12, metrics.pendingCount * 10 + 15)]}
        />

        <KpiSparklineCard
          label={t('admin.disbursedTotal')}
          value={formatETB(metrics.completedAmount)}
          deltaText={lang === 'am' ? `${metrics.completedCount} ተከፍሏል` : `${metrics.completedCount} settled`}
          subtext={lang === 'am' ? 'የሀገር ውስጥ መንገዶች' : 'completed domestic rails'}
          tone="emerald"
          icon={<IconCheck className="w-4 h-4" />}
          series={[12, 18, 24, 30, 42, 49, 60, Math.max(20, metrics.completedCount * 12 + 30)]}
        />

        <KpiSparklineCard
          label={t('admin.activeFilterRecords')}
          value={String(queue.length)}
          deltaText={statusFilterDisplay}
          subtext={lang === 'am' ? 'የተጣራ ዝርዝር' : 'filtered queue view'}
          tone="cyan"
          icon={<IconZap className="w-4 h-4" />}
          series={[15, 25, 22, 34, 38, 44, 48, Math.max(10, queue.length * 8 + 18)]}
        />
      </div>

      {/* Active Exported Batches Banner */}
      {activeBatches.length > 0 && (
        <div className="p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/[0.06] flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-cyan-300">{t('admin.lockedBatchesTitle')}</p>
              <p className="text-[11px] text-zinc-400">{t('admin.lockedBatchesSub')}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {activeBatches.map((batch) => (
              <button
                key={batch.batch_reference}
                type="button"
                onClick={() =>
                  setConfirmBatchModal({
                    batch_reference: batch.batch_reference,
                    count: batch.count,
                    total_amount: batch.total,
                  })
                }
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#09090b] border border-cyan-500/40 hover:border-emerald-400 text-xs font-mono text-white transition"
              >
                <span className="text-cyan-300 font-bold">{batch.batch_reference}</span>
                <span className="text-zinc-400">
                  {batch.count} · {formatETB(batch.total)}
                </span>
                <span className="text-emerald-400 font-semibold">{t('admin.confirmBatchAction')}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Segmented Filter Strip */}
      <div className="flex items-center justify-between gap-3">
        <SlidingTabs tabs={filterTabs} activeId={statusFilter} onChange={setStatusFilter} />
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
            {lang === 'am' ? 'እንደገና ሞክር' : 'Retry'}
          </button>
        </div>
      )}

      {/* Searchable Disbursement Table */}
      <AdminPayoutQueueTable
        queue={queue}
        onApprove={handleApprove}
        onManualComplete={handleManualComplete}
        onReject={handleReject}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onToggleSelectAllPending={handleToggleSelectAllPending}
        actionLoadingId={actionInProgressId}
        loading={loading}
      />

      {/* Confirm Locked Batch Paid Modal */}
      {confirmBatchModal && (
        <Modal
          isOpen={true}
          onClose={() => setConfirmBatchModal(null)}
          title={t('admin.confirmBatchTitle', { batch: confirmBatchModal.batch_reference })}
        >
          <form onSubmit={handleConfirmBatchSubmit} className="space-y-4">
            <p className="text-xs text-zinc-300 leading-relaxed">
              {t('admin.confirmBatchBody', {
                count: confirmBatchModal.count || 0,
                amount: formatETB(confirmBatchModal.total_amount || 0),
                batch: confirmBatchModal.batch_reference,
              })}
            </p>

            <TextInput
              label={t('admin.batchReceiptLabel')}
              placeholder="e.g. BULK-20261215-CBE"
              value={batchGatewayRef}
              onChange={(e) => setBatchGatewayRef(e.target.value)}
              required
            />

            <TextInput
              label={t('admin.manualNoteLabel')}
              placeholder={t('admin.manualNotePlaceholder')}
              value={batchNote}
              onChange={(e) => setBatchNote(e.target.value)}
            />

            <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
              <Button type="button" variant="secondary" onClick={() => setConfirmBatchModal(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                loading={actionInProgressId === 'batch-confirm'}
                disabled={batchGatewayRef.trim().length < 4}
                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
              >
                {t('admin.confirmBatchBtn')}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
