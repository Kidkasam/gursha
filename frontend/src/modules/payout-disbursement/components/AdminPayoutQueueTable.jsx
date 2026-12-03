import React, { useState } from 'react';
import { Button, Modal, TextInput, StatusPill, IconSearch } from '@/shared/ui';
import { useTranslation } from '@/shared/i18n';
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
  const { t, lang } = useTranslation();
  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const handleOpenRejectModal = (item) => {
    setRejectModalItem(item);
    setRejectReason(
      lang === 'am'
        ? 'በአስተዳዳሪ ውድቅ ተደርጓል። ቀሪ ሂሳብ ተመልሷል።'
        : 'Rejected by administrator. Ledger balance refunded.'
    );
  };

  const handleConfirmReject = async () => {
    if (!rejectModalItem) return;
    await onReject(rejectModalItem.id, rejectReason.trim());
    setRejectModalItem(null);
    setRejectReason('');
  };

  const qList = Array.isArray(queue)
    ? queue
    : Array.isArray(queue?.data)
    ? queue.data
    : [];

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

  const renderMethodPill = (method) => {
    switch (method) {
      case PayoutMethod.TELEBIRR:
        return <StatusPill status={lang === 'am' ? 'ቴሌብር' : 'Telebirr'} tone="amber" />;
      case PayoutMethod.CBE_BIRR:
        return <StatusPill status={lang === 'am' ? 'ሲቢኢ ብር' : 'CBE Birr'} tone="purple" />;
      case PayoutMethod.AIRTIME:
        return <StatusPill status={lang === 'am' ? 'አየር ሰዓት' : 'Airtime'} tone="emerald" />;
      default:
        return <StatusPill status={String(method || 'Rail').toUpperCase()} tone="neutral" />;
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
      {/* Toolbar */}
      <div className="px-5 py-4 border-b border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
            <IconSearch className="w-3.5 h-3.5" />
          </span>
          <input
            type="text"
            placeholder={t('admin.searchPayoutsPlaceholder')}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[#09090b] border border-white/[0.08] focus:border-emerald-500/50 focus:outline-none text-white placeholder-zinc-500 transition-colors"
          />
        </div>
        <span className="text-xs text-zinc-400 whitespace-nowrap font-mono">
          {t('common.shownCount', { count: filteredQueue.length })}
        </span>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-white/[0.07] text-xs">
          <thead className="bg-[#09090b] text-left text-[10px] font-mono font-semibold text-zinc-400 uppercase tracking-[0.14em]">
            <tr>
              <th className="px-5 py-3">{t('admin.colIdRef')}</th>
              <th className="px-5 py-3">{t('admin.colRequestedAt')}</th>
              <th className="px-5 py-3">{t('admin.colRecipient')}</th>
              <th className="px-5 py-3">{t('admin.colRail')}</th>
              <th className="px-5 py-3 text-right">{t('admin.colAmount')}</th>
              <th className="px-5 py-3">{t('admin.colStatus')}</th>
              <th className="px-5 py-3 text-right">{t('admin.colActions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05] text-zinc-300">
            {loading && queue.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-5 py-12 text-center text-zinc-400">
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                    <span>{t('common.loading')}</span>
                  </div>
                </td>
              </tr>
            ) : filteredQueue.length === 0 ? (
              <tr>
                <td colSpan="7" className="px-5 py-12 text-center text-zinc-400">
                  <p className="font-semibold text-white text-sm">{t('admin.noPayoutsFound')}</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    {searchTerm ? t('common.noData') : t('admin.noPayoutsSub')}
                  </p>
                </td>
              </tr>
            ) : (
              filteredQueue.map((req) => {
                const isPending = req.status === WithdrawalStatus.PENDING;
                const isActionDisabled = actionLoadingId !== null;

                return (
                  <tr key={req.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-3.5 font-mono text-zinc-400">
                      <span className="font-semibold text-white">#{req.id}</span>
                      {req.reference && (
                        <div className="text-[10px] text-zinc-500 truncate max-w-[130px]">
                          {req.reference}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-zinc-400 font-mono whitespace-nowrap text-[11px]">
                      {formatDate(req.created_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[10px] font-mono font-bold text-zinc-300 shrink-0">
                          U{req.user_id || '?'}
                        </div>
                        <div>
                          <div className="font-medium text-white font-mono">
                            {req.account_number}
                          </div>
                          {req.user_id && (
                            <div className="text-[10px] text-zinc-500 font-mono">
                              {t('admin.viewerPrefix', { id: req.user_id })}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">{renderMethodPill(req.method)}</td>
                    <td className="px-5 py-3.5 text-right font-mono font-bold text-white whitespace-nowrap tabular-nums">
                      {formatETB(req.amount)}
                    </td>
                    <td className="px-5 py-3.5">
                      <PayoutStatusBadge status={req.status} />
                      {req.failure_reason && (
                        <div
                          className="text-[10px] text-rose-400 mt-1 line-clamp-1"
                          title={req.failure_reason}
                        >
                          {req.failure_reason}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {isPending ? (
                        <div className="flex items-center gap-2 justify-end">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => onApprove(req.id)}
                            loading={actionLoadingId === req.id}
                            disabled={isActionDisabled}
                            className="font-bold text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
                          >
                            {t('common.approve')}
                          </Button>
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => handleOpenRejectModal(req)}
                            disabled={isActionDisabled}
                            className="rounded-lg text-xs"
                          >
                            {t('common.reject')}
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-zinc-500 font-mono">
                          {req.status === WithdrawalStatus.COMPLETED
                            ? t('admin.disbursedWord')
                            : req.status === WithdrawalStatus.REJECTED
                            ? t('admin.refundedWord')
                            : t('admin.finalizedWord')}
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

      {/* Reject Reason Modal */}
      {rejectModalItem && (
        <Modal
          isOpen={true}
          onClose={() => setRejectModalItem(null)}
          title={t('admin.rejectTitle', { id: rejectModalItem.id })}
        >
          <div className="flex flex-col gap-4">
            <p className="text-sm text-zinc-300">
              {t('admin.rejectWarningPrefix')}{' '}
              <span className="font-semibold text-rose-400">{t('admin.rejectWarningMid')}</span>{' '}
              {t('admin.rejectWarningRefund')}{' '}
              <span className="font-semibold text-emerald-400 font-mono">
                {formatETB(rejectModalItem.amount)}
              </span>{' '}
              {t('admin.rejectWarningSuffix', { id: rejectModalItem.user_id })}
            </p>

            <TextInput
              label={t('admin.rejectReasonLabel')}
              placeholder={t('admin.rejectReasonPlaceholder')}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.08]">
              <Button variant="outline" onClick={() => setRejectModalItem(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                variant="danger"
                onClick={handleConfirmReject}
                loading={actionLoadingId === rejectModalItem.id}
              >
                {t('admin.confirmRejectRefund')}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
