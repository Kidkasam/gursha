import React, { useCallback, useEffect, useState } from 'react';
import {
  fetchAdminUsersApi,
  fetchAdvertiserKybDocumentBlobApi,
  reviewAdminAdvertiserKybApi,
  updateAdminUserRoleApi,
  updateAdminUserSuspensionApi,
} from '../api/authApi';
import { useAuth } from '../hooks/useAuth';
import { extractApiErrorMessage, formatDate } from '@/shared/utils';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import {
  Button,
  Dropdown,
  IconBuilding,
  IconRefresh,
  IconSearch,
  IconShieldCheck,
  IconUser,
  KpiSparklineCard,
  Modal,
  SlidingTabs,
  StatusPill,
  TextInput,
} from '@/shared/ui';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const { t } = useTranslation();

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [summary, setSummary] = useState({ total: 0, viewers: 0, advertisers: 0, admins: 0, suspended: 0, pending_kyb: 0 });
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [kybFilter, setKybFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);

  const [roleModalUser, setRoleModalUser] = useState(null);
  const [nextRole, setNextRole] = useState('advertiser');
  const [companyInput, setCompanyInput] = useState('');

  const [suspendModalUser, setSuspendModalUser] = useState(null);
  const [suspendReason, setSuspendReason] = useState('');

  const [kybModalUser, setKybModalUser] = useState(null);
  const [kybRejectReason, setKybRejectReason] = useState('');
  const [kybDocPreviewUrl, setKybDocPreviewUrl] = useState('');
  const [kybDocMime, setKybDocMime] = useState('');
  const [kybDocError, setKybDocError] = useState('');
  const [loadingKybDoc, setLoadingKybDoc] = useState(false);

  const loadUsers = useCallback(async (targetPage = page) => {
    setLoading(true);
    try {
      const res = await fetchAdminUsersApi({
        role: roleFilter,
        status: statusFilter,
        kyb: kybFilter,
        q: searchInput.trim() || undefined,
        page: targetPage,
        per_page: 25,
      });
      setUsers(Array.isArray(res?.data) ? res.data : []);
      setMeta(res?.meta ?? null);
      if (res?.summary) {
        setSummary(res.summary);
      }
    } catch (err) {
      showToast(err?.response?.data?.message || t('adminUsers.loadFailedErr'), 'error');
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, statusFilter, kybFilter, searchInput, showToast, t]);

  useEffect(() => {
    loadUsers(page);
  }, [loadUsers, page]);

  const handleOpenRoleModal = (target) => {
    setRoleModalUser(target);
    setNextRole(target.role === 'advertiser' ? 'viewer' : 'advertiser');
    setCompanyInput(target.company_name || '');
  };

  const handleSaveRole = async (e) => {
    e.preventDefault();
    if (!roleModalUser) return;
    setUpdatingId(roleModalUser.id);
    try {
      await updateAdminUserRoleApi(roleModalUser.id, {
        role: nextRole,
        company_name: companyInput.trim() || null,
      });
      showToast(t('adminUsers.roleUpdatedToast'), 'success');
      setRoleModalUser(null);
      await loadUsers(page);
    } catch (err) {
      showToast(err?.response?.data?.message || t('adminUsers.actionFailedErr'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleToggleSuspension = async (target, shouldSuspend, reasonText = '') => {
    setUpdatingId(target.id);
    try {
      await updateAdminUserSuspensionApi(target.id, {
        suspended: shouldSuspend,
        reason: reasonText.trim() || null,
      });
      showToast(
        shouldSuspend ? t('adminUsers.suspendedToast') : t('adminUsers.reactivatedToast'),
        shouldSuspend ? 'info' : 'success'
      );
      setSuspendModalUser(null);
      setSuspendReason('');
      await loadUsers(page);
    } catch (err) {
      showToast(err?.response?.data?.message || t('adminUsers.actionFailedErr'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const closeKybModal = () => {
    if (kybDocPreviewUrl) {
      URL.revokeObjectURL(kybDocPreviewUrl);
    }
    setKybModalUser(null);
    setKybRejectReason('');
    setKybDocPreviewUrl('');
    setKybDocMime('');
    setKybDocError('');
  };

  const handleOpenKybModal = async (target) => {
    if (kybDocPreviewUrl) {
      URL.revokeObjectURL(kybDocPreviewUrl);
    }
    setKybModalUser(target);
    setKybRejectReason(target?.kyb_rejection_reason || '');
    setKybDocPreviewUrl('');
    setKybDocMime('');
    setKybDocError('');

    if (!target?.has_business_license) return;

    setLoadingKybDoc(true);
    try {
      const blob = await fetchAdvertiserKybDocumentBlobApi(target.id);
      const url = URL.createObjectURL(blob);
      setKybDocPreviewUrl(url);
      setKybDocMime(blob.type || '');
    } catch (err) {
      setKybDocPreviewUrl('');
      setKybDocError(extractApiErrorMessage(err, t('adminUsers.kybDocLoadErr')));
    } finally {
      setLoadingKybDoc(false);
    }
  };

  const handleReviewKyb = async (action) => {
    if (!kybModalUser) return;
    setUpdatingId(kybModalUser.id);
    try {
      await reviewAdminAdvertiserKybApi(kybModalUser.id, {
        action,
        ...(action === 'reject' ? { reason: kybRejectReason.trim() } : {}),
      });
      showToast(
        action === 'approve' ? t('adminUsers.kybApprovedToast') : t('adminUsers.kybRejectedToast'),
        action === 'approve' ? 'success' : 'info'
      );
      closeKybModal();
      await loadUsers(page);
    } catch (err) {
      showToast(err?.response?.data?.message || t('adminUsers.actionFailedErr'), 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const roleTabs = [
    { id: 'all', label: `${t('common.all')} (${summary.total})` },
    { id: 'viewer', label: `${t('auth.demoViewer')} (${summary.viewers})` },
    { id: 'advertiser', label: `${t('auth.demoAdvertiser')} (${summary.advertisers})` },
    { id: 'admin', label: `${t('auth.demoAdmin')} (${summary.admins})` },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            {t('adminUsers.eyebrow')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('adminUsers.title')}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">{t('adminUsers.subtitle')}</p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => loadUsers(page)}
          loading={loading}
          disabled={loading}
          className="bg-[#111113] border-white/[0.08] text-zinc-200 hover:text-white rounded-lg"
        >
          <IconRefresh className="w-3.5 h-3.5" />
          <span>{t('common.refresh')}</span>
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiSparklineCard
          label={t('adminUsers.totalAccounts')}
          value={String(summary.total)}
          tone="cyan"
          icon={<IconUser className="w-4 h-4" />}
        />
        <KpiSparklineCard
          label={t('adminUsers.viewerAccounts')}
          value={String(summary.viewers)}
          tone="emerald"
          icon={<IconUser className="w-4 h-4" />}
        />
        <KpiSparklineCard
          label={t('adminUsers.advertiserBrands')}
          value={String(summary.advertisers)}
          deltaText={
            Number(summary.pending_kyb || 0) > 0
              ? `${summary.pending_kyb} ${t('adminUsers.pendingKybCard')}`
              : undefined
          }
          tone="purple"
          icon={<IconBuilding className="w-4 h-4" />}
        />
        <KpiSparklineCard
          label={t('adminUsers.suspendedAccounts')}
          value={String(summary.suspended)}
          tone="amber"
          icon={<IconShieldCheck className="w-4 h-4" />}
        />
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <SlidingTabs
          tabs={roleTabs}
          activeId={roleFilter}
          onChange={(next) => {
            setRoleFilter(next);
            setPage(1);
          }}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-36">
            <Dropdown
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: t('adminUsers.statusAll') },
                { value: 'active', label: t('common.active') },
                { value: 'suspended', label: t('adminUsers.statusSuspended') },
              ]}
            />
          </div>

          <div className="w-40">
            <Dropdown
              value={kybFilter}
              onChange={(e) => {
                setKybFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: 'all', label: t('adminUsers.kybFilterAll') },
                { value: 'pending', label: t('adminUsers.kybFilterPending') },
                { value: 'verified', label: t('adminUsers.kybFilterVerified') },
                { value: 'rejected', label: t('adminUsers.kybFilterRejected') },
              ]}
            />
          </div>

          <div className="relative w-full sm:w-64">
            <IconSearch className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder={t('adminUsers.searchPlaceholder')}
              className="w-full rounded-lg border border-white/[0.08] bg-[#111113] pl-8 pr-3 py-2 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-emerald-500/50"
            />
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.06] text-xs">
            <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
              <tr>
                <th className="px-4 py-3">{t('adminUsers.colAccount')}</th>
                <th className="px-4 py-3">{t('adminUsers.colRole')}</th>
                <th className="px-4 py-3">{t('adminUsers.colContact')}</th>
                <th className="px-4 py-3">{t('adminUsers.colVerification')}</th>
                <th className="px-4 py-3">{t('adminUsers.colStanding')}</th>
                <th className="px-4 py-3 text-right">{t('admin.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-10 text-center text-zinc-500 font-mono">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-10 text-center text-zinc-500">
                    {t('adminUsers.noUsersFound')}
                  </td>
                </tr>
              ) : (
                users.map((row) => {
                  const isSelfOrAdmin = row.role === 'admin' || row.id === currentUser?.id;
                  const busy = updatingId === row.id;

                  return (
                    <tr key={row.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-white">{row.name}</div>
                        <div className="text-[11px] text-zinc-500 font-mono">
                          #{row.id}
                          {row.company_name ? ` · ${row.company_name}` : ''}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <StatusPill
                          status={t(`common.roles.${row.role}`, row.role)}
                          tone={
                            row.role === 'admin'
                              ? 'cyan'
                              : row.role === 'advertiser'
                              ? 'purple'
                              : 'emerald'
                          }
                        />
                      </td>

                      <td className="px-4 py-3 font-mono text-[11px]">
                        <div className="text-zinc-200">{row.phone}</div>
                        <div className="text-zinc-500 truncate max-w-[190px]">
                          {row.email || '—'}
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <StatusPill
                            status={row.phone_verified ? t('adminUsers.phoneOk') : t('adminUsers.phonePending')}
                            tone={row.phone_verified ? 'emerald' : 'amber'}
                          />
                          {row.email && (
                            <StatusPill
                              status={row.email_verified ? t('adminUsers.emailOk') : t('adminUsers.emailPending')}
                              tone={row.email_verified ? 'emerald' : 'neutral'}
                            />
                          )}
                          {row.role === 'advertiser' && (
                            <StatusPill
                              status={t(
                                `profile.kybStatus.${row.advertiser_verified ? 'verified' : row.kyb_status || 'unverified'}`,
                                row.kyb_status || 'unverified'
                              )}
                              tone={
                                row.advertiser_verified
                                  ? 'emerald'
                                  : row.kyb_status === 'pending'
                                  ? 'amber'
                                  : row.kyb_status === 'rejected'
                                  ? 'rose'
                                  : 'neutral'
                              }
                            />
                          )}
                        </div>
                        {row.role === 'advertiser' && row.tin_number && (
                          <p className="text-[10px] font-mono text-zinc-400 mt-1">
                            TIN {row.tin_number}
                          </p>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {row.suspended ? (
                          <div>
                            <StatusPill status={t('adminUsers.statusSuspended')} tone="rose" />
                            {row.suspension_reason && (
                              <p className="text-[10px] text-rose-300/80 mt-1 max-w-[180px] truncate">
                                {row.suspension_reason}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div>
                            <StatusPill status={t('common.active')} tone="emerald" />
                            {row.created_at && (
                              <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                                {formatDate(row.created_at)}
                              </p>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right">
                        {isSelfOrAdmin ? (
                          <span className="text-[11px] font-mono text-zinc-500">
                            {t('adminUsers.protectedAccount')}
                          </span>
                        ) : (
                          <div className="inline-flex flex-wrap justify-end gap-2">
                            {row.role === 'advertiser' && (
                              <Button
                                size="sm"
                                variant={row.kyb_status === 'pending' ? 'primary' : 'secondary'}
                                disabled={busy}
                                onClick={() => handleOpenKybModal(row)}
                                className={
                                  row.kyb_status === 'pending'
                                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px]'
                                    : 'bg-[#09090b] border-white/[0.1] text-zinc-200 hover:text-white text-[11px]'
                                }
                              >
                                {t('adminUsers.reviewKybBtn')}
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={busy}
                              onClick={() => handleOpenRoleModal(row)}
                              className="bg-[#09090b] border-white/[0.1] text-zinc-200 hover:text-white text-[11px]"
                            >
                              {row.role === 'advertiser'
                                ? t('adminUsers.makeViewerBtn')
                                : t('adminUsers.makeAdvertiserBtn')}
                            </Button>

                            {row.suspended ? (
                              <Button
                                size="sm"
                                variant="primary"
                                disabled={busy}
                                loading={busy}
                                onClick={() => handleToggleSuspension(row, false)}
                                className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px]"
                              >
                                {t('adminUsers.reactivateBtn')}
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={busy}
                                onClick={() => {
                                  setSuspendModalUser(row);
                                  setSuspendReason('');
                                }}
                                className="bg-rose-950/50 border-rose-500/30 text-rose-300 hover:bg-rose-500/20 text-[11px]"
                              >
                                {t('adminUsers.suspendBtn')}
                              </Button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.last_page > 1 && (
          <div className="px-4 py-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-zinc-400 font-mono">
            <span>
              {t('common.showingRange', {
                from: (meta.current_page - 1) * meta.per_page + 1,
                to: Math.min(meta.total, meta.current_page * meta.per_page),
                total: meta.total,
                page: meta.current_page,
                lastPage: meta.last_page,
              })}
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={meta.current_page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                {t('common.prev')}
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('common.next')}
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Role Switch Modal */}
      <Modal
        isOpen={Boolean(roleModalUser)}
        onClose={() => setRoleModalUser(null)}
        title={t('adminUsers.roleModalTitle', { name: roleModalUser?.name || '' })}
      >
        <form onSubmit={handleSaveRole} className="space-y-4">
          <Dropdown
            label={t('adminUsers.colRole')}
            value={nextRole}
            onChange={(e) => setNextRole(e.target.value)}
            options={[
              { value: 'viewer', label: t('common.roles.viewer') },
              { value: 'advertiser', label: t('common.roles.advertiser') },
            ]}
          />

          <TextInput
            label={t('profile.companyName')}
            placeholder={t('profile.companyPlaceholder')}
            value={companyInput}
            onChange={(e) => setCompanyInput(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setRoleModalUser(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              loading={updatingId === roleModalUser?.id}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
            >
              {t('common.saveChanges')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Suspend Account Modal */}
      <Modal
        isOpen={Boolean(suspendModalUser)}
        onClose={() => setSuspendModalUser(null)}
        title={t('adminUsers.suspendModalTitle', { name: suspendModalUser?.name || '' })}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (suspendModalUser) {
              handleToggleSuspension(suspendModalUser, true, suspendReason);
            }
          }}
          className="space-y-4"
        >
          <p className="text-xs text-zinc-400 leading-relaxed">
            {t('adminUsers.suspendModalDesc')}
          </p>

          <TextInput
            label={t('adminUsers.suspendReasonLabel')}
            placeholder={t('adminUsers.suspendReasonPlaceholder')}
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
          />

            <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setSuspendModalUser(null)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              loading={updatingId === suspendModalUser?.id}
              className="bg-rose-500 hover:bg-rose-400 text-white font-bold"
            >
              {t('adminUsers.confirmSuspendBtn')}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Advertiser KYB Review Modal */}
      <Modal
        isOpen={Boolean(kybModalUser)}
        onClose={closeKybModal}
        maxWidth="max-w-xl"
        title={t('adminUsers.kybModalTitle', {
          brand: kybModalUser?.company_name || kybModalUser?.name || '',
        })}
      >
        {kybModalUser && (
          <div className="space-y-4">
            <div className="rounded-lg bg-[#09090b] border border-white/[0.08] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                  {t('adminUsers.kybTinLabel')}
                </span>
                <span className="font-mono font-bold text-white text-sm">
                  {kybModalUser.tin_number || t('profile.notSet')}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                  {t('adminUsers.kybSubmittedAt')}
                </span>
                <span className="font-mono text-zinc-300">
                  {kybModalUser.kyb_submitted_at
                    ? formatDate(kybModalUser.kyb_submitted_at)
                    : t('profile.notSet')}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 block">
                  {t('adminUsers.kybCurrentStatusLabel')}
                </span>
                <div className="mt-0.5">
                  <StatusPill
                    status={t(
                      `profile.kybStatus.${
                        kybModalUser.advertiser_verified
                          ? 'verified'
                          : kybModalUser.kyb_status || 'unverified'
                      }`,
                      kybModalUser.kyb_status || 'unverified'
                    )}
                    tone={
                      kybModalUser.advertiser_verified
                        ? 'emerald'
                        : kybModalUser.kyb_status === 'pending'
                        ? 'amber'
                        : kybModalUser.kyb_status === 'rejected'
                        ? 'rose'
                        : 'neutral'
                    }
                  />
                </div>
              </div>
            </div>

            {kybModalUser.kyb_rejection_reason && (
              <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200">
                {t('adminUsers.kybRejectionReasonLine', { reason: kybModalUser.kyb_rejection_reason })}
              </div>
            )}

            <div className="rounded-lg bg-[#09090b] border border-white/[0.08] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-zinc-200">
                  {t('adminUsers.kybDocumentLabel')}
                </span>
                {kybDocPreviewUrl && (
                  <div className="flex items-center gap-3">
                    <a
                      href={kybDocPreviewUrl}
                      download={`gursha-kyb-${kybModalUser.id}`}
                      className="text-[11px] font-mono text-zinc-300 hover:text-white underline"
                    >
                      {t('profile.kybDocDownload')}
                    </a>
                    <a
                      href={kybDocPreviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-mono text-emerald-400 hover:underline"
                    >
                      {t('adminUsers.kybOpenDocBtn')}
                    </a>
                  </div>
                )}
              </div>

              {loadingKybDoc ? (
                <p className="text-xs font-mono text-zinc-400 py-4">{t('common.loading')}</p>
              ) : kybDocError ? (
                <p className="text-xs text-rose-300 py-3">{kybDocError}</p>
              ) : !kybModalUser.has_business_license || !kybDocPreviewUrl ? (
                <p className="text-xs text-zinc-500 py-3">{t('adminUsers.kybNoDocument')}</p>
              ) : kybDocMime.startsWith('image/') ? (
                <img
                  src={kybDocPreviewUrl}
                  alt={t('adminUsers.kybDocumentLabel')}
                  className="max-h-72 w-full object-contain rounded-lg border border-white/[0.06] bg-black"
                />
              ) : (
                <iframe
                  title={t('adminUsers.kybDocumentLabel')}
                  src={kybDocPreviewUrl}
                  className="w-full h-72 rounded-lg border border-white/[0.06] bg-white"
                />
              )}
            </div>

            <div className="pt-2 border-t border-white/[0.08] space-y-3">
              <TextInput
                label={t('adminUsers.kybRejectReasonLabel')}
                placeholder={t('adminUsers.kybRejectReasonPlaceholder')}
                value={kybRejectReason}
                onChange={(e) => setKybRejectReason(e.target.value)}
              />

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button type="button" variant="secondary" onClick={closeKybModal}>
                  {t('common.cancel')}
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  loading={updatingId === kybModalUser.id}
                  disabled={updatingId !== null || kybRejectReason.trim().length < 4}
                  onClick={() => handleReviewKyb('reject')}
                >
                  {t('adminUsers.kybRejectBtn')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  loading={updatingId === kybModalUser.id}
                  disabled={
                    updatingId !== null ||
                    !kybModalUser.tin_number ||
                    !kybModalUser.has_business_license
                  }
                  onClick={() => handleReviewKyb('approve')}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                >
                  {t('adminUsers.kybApproveBtn')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
