import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchVideoPlaybackTokenApi,
  reviewAdminCampaignApi,
  useManagedCampaigns,
} from '@/modules/campaign-media';
import { extractApiErrorMessage, formatETB, formatDate } from '@/shared/utils';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import {
  Button,
  Modal,
  TextInput,
  KpiSparklineCard,
  SlidingTabs,
  StatusPill,
  IconBuilding,
  IconCheck,
  IconShieldCheck,
  IconRefresh,
  IconSearch,
} from '@/shared/ui';

export default function AdminCampaignsPage() {
  const { campaigns, loading, updatingId, refetch, toggleStatus, closeCampaign } = useManagedCampaigns();
  const { showToast } = useToast();
  const { t, lang } = useTranslation();

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [closingCamp, setClosingCamp] = useState(null);
  const [closingReason, setClosingReason] = useState('');

  const [reviewCamp, setReviewCamp] = useState(null);
  const [reviewReason, setReviewReason] = useState('');
  const [reviewStreamUrl, setReviewStreamUrl] = useState('');
  const [reviewVideoLoading, setReviewVideoLoading] = useState(false);
  const [reviewVideoError, setReviewVideoError] = useState('');
  const [reviewBusy, setReviewBusy] = useState(false);

  const counts = useMemo(() => {
    const active = campaigns.filter((c) => c.status === 'active').length;
    const pendingReview = campaigns.filter((c) => c.status === 'pending_review').length;
    const paused = campaigns.filter((c) => c.status === 'paused').length;
    const draft = campaigns.filter((c) => c.status === 'draft').length;
    const depleted = campaigns.filter(
      (c) => c.status === 'depleted' || Number(c.remaining_budget || 0) <= 0
    ).length;
    return { active, pending_review: pendingReview, paused, draft, depleted };
  }, [campaigns]);

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (statusFilter !== 'all' && String(c.status).toLowerCase() !== statusFilter) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        String(c.id).includes(q) ||
        String(c.title || '')
          .toLowerCase()
          .includes(q) ||
        String(c.advertiser_name || '')
          .toLowerCase()
          .includes(q)
      );
    });
  }, [campaigns, statusFilter, searchQuery]);

  const handleToggle = async (camp) => {
    const nextStatus = camp.status === 'active' ? 'paused' : 'active';
    try {
      await toggleStatus(camp.id, nextStatus);
      showToast(
        lang === 'am'
          ? `ማስታወቂያ #${camp.id} አሁን ${t(`common.${nextStatus}`, nextStatus)} ነው።`
          : `Campaign #${camp.id} is now ${nextStatus}.`,
        nextStatus === 'active' ? 'success' : 'info'
      );
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          (lang === 'am' ? `ማስታወቂያ #${camp.id} ማዘመን አልተቻለም።` : `Unable to update campaign #${camp.id}.`),
        'error'
      );
    }
  };

  const handleCloseSubmit = async (e) => {
    e.preventDefault();
    if (!closingCamp) return;
    try {
      const res = await closeCampaign(closingCamp.id, closingReason.trim() || undefined);
      showToast(
        t('advertiser.closedToast', {
          title: closingCamp.title,
          amount: formatETB(res?.refunded_amount ?? 0),
        }),
        'success'
      );
      setClosingCamp(null);
      setClosingReason('');
    } catch (err) {
      showToast(err?.response?.data?.message || t('advertiser.closeCampaignErr'), 'error');
    }
  };

  const handleOpenReview = async (camp) => {
    setReviewCamp(camp);
    setReviewReason('');
    setReviewVideoError('');
    setReviewStreamUrl(camp?.has_uploaded_media ? '' : camp?.video_url || '');
    setReviewVideoLoading(true);
    try {
      const res = await fetchVideoPlaybackTokenApi(camp.id);
      const signed = res?.data?.stream_url || res?.data?.video_url || (!camp?.has_uploaded_media ? camp?.video_url : '');
      setReviewStreamUrl(signed || '');
      if (!signed) {
        setReviewVideoError(t('admin.reviewAdVideoErr'));
      }
    } catch (err) {
      if (camp?.has_uploaded_media) {
        setReviewStreamUrl('');
        setReviewVideoError(extractApiErrorMessage(err, t('admin.reviewAdVideoErr')));
      } else {
        setReviewStreamUrl(camp?.video_url || '');
      }
    } finally {
      setReviewVideoLoading(false);
    }
  };

  const handleSubmitReview = async (action) => {
    if (!reviewCamp) return;
    setReviewBusy(true);
    try {
      await reviewAdminCampaignApi(reviewCamp.id, {
        action,
        ...(action === 'reject' ? { reason: reviewReason.trim() } : {}),
      });
      showToast(
        t(action === 'approve' ? 'admin.reviewAdApprovedToast' : 'admin.reviewAdRejectedToast', {
          id: reviewCamp.id,
        }),
        action === 'approve' ? 'success' : 'info'
      );
      setReviewCamp(null);
      setReviewReason('');
      setReviewStreamUrl('');
      await refetch();
    } catch (err) {
      showToast(err?.response?.data?.message || t('advertiser.closeCampaignErr'), 'error');
    } finally {
      setReviewBusy(false);
    }
  };

  const tabs = [
    { id: 'all', label: `${t('common.all')} (${campaigns.length})` },
    { id: 'pending_review', label: `${t('admin.pendingReviewTab')} (${counts.pending_review})` },
    { id: 'active', label: `${t('common.active')} (${counts.active})` },
    { id: 'paused', label: `${t('common.paused')} (${counts.paused})` },
    { id: 'draft', label: `${t('common.draft')} (${counts.draft})` },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            {t('admin.campaignsModEyebrow')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('admin.campaignsModTitle')}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            {t('admin.campaignsModSub')}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={refetch}
          loading={loading}
          disabled={loading}
          className="bg-[#111113] border-white/[0.08] text-zinc-200 hover:text-white rounded-lg"
        >
          <IconRefresh className="w-3.5 h-3.5" />
          <span>{t('admin.refreshCampaigns')}</span>
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiSparklineCard
          label={t('admin.totalPlatformQuests')}
          value={String(campaigns.length)}
          deltaText={lang === 'am' ? `${counts.active} ንቁ` : `${counts.active} live`}
          subtext={lang === 'am' ? 'በሁሉም አስተዋዋቂዎች' : 'across all advertisers'}
          tone="emerald"
          icon={<IconBuilding className="w-4 h-4" />}
          series={[Math.max(1, campaigns.length - 3), Math.max(1, campaigns.length - 1), campaigns.length]}
        />
        <KpiSparklineCard
          label={t('admin.pausedDraftReview')}
          value={String(counts.pending_review + counts.paused + counts.draft)}
          deltaText={
            counts.pending_review > 0
              ? t('admin.pendingReviewBadgeCount', { count: counts.pending_review })
              : `${counts.draft} ${t('common.draft').toLowerCase()}`
          }
          subtext={`${counts.paused} ${t('common.paused').toLowerCase()} · ${counts.draft} ${t('common.draft').toLowerCase()}`}
          tone="amber"
          icon={<IconShieldCheck className="w-4 h-4" />}
          series={[counts.draft, counts.pending_review, counts.pending_review + counts.paused + counts.draft]}
        />
        <KpiSparklineCard
          label={t('admin.totalVerifiedViews')}
          value={String(campaigns.reduce((s, c) => s + Number(c.views_count || 0), 0))}
          deltaText={lang === 'am' ? 'ሁሉም ማስታወቂያዎች' : 'All campaigns'}
          subtext={lang === 'am' ? 'የተረጋገጡ እይታዎች' : 'tracked interactions'}
          tone="cyan"
          icon={<IconCheck className="w-4 h-4" />}
          series={
            campaigns.length > 0
              ? campaigns.slice(0, 7).map((c) => Number(c.views_count || 0))
              : [0, 0]
          }
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SlidingTabs tabs={tabs} activeId={statusFilter} onChange={setStatusFilter} />

        <div className="relative w-full sm:w-72">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
            <IconSearch className="w-3.5 h-3.5" />
          </span>
          <input
            type="text"
            placeholder={t('admin.searchCampaignsPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[#111113] border border-white/[0.08] focus:border-emerald-500/50 focus:outline-none text-white placeholder-zinc-500"
          />
        </div>
      </div>

      {/* Moderation Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.06] text-xs">
            <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
              <tr>
                <th className="px-4 py-3">{t('advertiser.colCampaignSchedule')}</th>
                <th className="px-4 py-3">{t('advertiser.colEscrowReserve')}</th>
                <th className="px-4 py-3">{t('advertiser.colCpv')}</th>
                <th className="px-4 py-3">{lang === 'am' ? 'እይታዎች' : 'Views'}</th>
                <th className="px-4 py-3">{t('advertiser.colStatus')}</th>
                <th className="px-4 py-3 text-right">{t('advertiser.colControls')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-12 text-center text-zinc-500">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                filtered.map((camp) => {
                  const st = String(camp.status || 'draft').toLowerCase();
                  const rem = Number(camp.remaining_budget ?? 0);
                  const bud = Number(camp.budget ?? rem) || 1;
                  const pct = Math.min(100, Math.max(0, Math.round((rem / bud) * 100)));
                  const canToggle = st === 'active' || st === 'paused';

                  return (
                    <tr key={camp.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-white">{camp.title}</p>
                          {camp.advertiser_verified ? (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              {t('admin.verifiedBrandTag')}
                            </span>
                          ) : (
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/25">
                              {t('admin.unverifiedBrandTag')}
                            </span>
                          )}
                        </div>
                        <p className="text-[10px] font-mono text-zinc-500">
                          #{camp.id} · {camp.advertiser_company_name || camp.advertiser_name || `${t('auth.demoAdvertiser')} #${camp.advertiser_id}`} ·{' '}
                          {formatDate(camp.created_at)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 min-w-[160px]">
                        <div className="space-y-1">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className="text-white font-semibold">{formatETB(rem)}</span>
                            <span className="text-zinc-500">{pct}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-amber-300 whitespace-nowrap">
                        {formatETB(camp.reward_per_view ?? 0)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-white">
                        {Number(camp.views_count || 0)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill
                          status={t(`common.${st}`, camp.status || 'draft')}
                          tone={
                            st === 'active'
                              ? 'emerald'
                              : st === 'paused' || st === 'pending_review'
                              ? 'amber'
                              : st === 'depleted'
                              ? 'rose'
                              : 'neutral'
                          }
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {st === 'pending_review' ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleOpenReview(camp)}
                              disabled={updatingId !== null}
                              className="text-xs rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold"
                            >
                              {t('admin.reviewAdBtn')}
                            </Button>
                          ) : canToggle ? (
                            <Button
                              variant={st === 'active' ? 'secondary' : 'primary'}
                              size="sm"
                              onClick={() => handleToggle(camp)}
                              loading={updatingId === camp.id}
                              disabled={updatingId !== null}
                              className={`text-xs rounded-lg ${
                                st === 'active'
                                  ? 'bg-[#09090b] border-white/[0.1] text-amber-300 hover:border-amber-500/40'
                                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold'
                              }`}
                            >
                              {st === 'active' ? t('common.pause') : t('common.activate')}
                            </Button>
                          ) : (
                            <span className="text-[11px] font-mono text-zinc-500 uppercase">
                              {t(`common.${st}`, st)}
                            </span>
                          )}
                          {st !== 'completed' && (
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                setClosingCamp(camp);
                                setClosingReason('');
                              }}
                              disabled={updatingId !== null}
                              className="text-xs rounded-lg"
                            >
                              {t('advertiser.closeBtn')}
                            </Button>
                          )}
                          <Link
                            to="/advertiser"
                            className="text-[11px] font-mono text-zinc-400 hover:text-white px-2 py-1 rounded bg-[#09090b] border border-white/[0.08]"
                          >
                            {t('common.analytics')}
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        isOpen={Boolean(closingCamp)}
        onClose={() => setClosingCamp(null)}
        title={t('advertiser.closeCampaignTitle')}
      >
        {closingCamp && (
          <form onSubmit={handleCloseSubmit} className="space-y-4">
            <p className="text-xs text-zinc-300 leading-relaxed">
              {t('advertiser.closeCampaignBody', {
                title: closingCamp.title,
                amount: formatETB(closingCamp.remaining_budget ?? 0),
              })}
            </p>
            <TextInput
              label={t('advertiser.closeReasonLabel')}
              placeholder={t('advertiser.closeReasonPlaceholder')}
              value={closingReason}
              onChange={(e) => setClosingReason(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
              <Button type="button" variant="secondary" onClick={() => setClosingCamp(null)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" variant="danger" loading={updatingId === closingCamp.id}>
                {t('advertiser.confirmCloseBtn')}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Pre-Publish Ad Content Review Modal */}
      <Modal
        isOpen={Boolean(reviewCamp)}
        onClose={() => {
          setReviewCamp(null);
          setReviewStreamUrl('');
          setReviewVideoError('');
          setReviewReason('');
        }}
        maxWidth="max-w-2xl"
        title={t('admin.reviewAdModalTitle', { id: reviewCamp?.id || '' })}
      >
        {reviewCamp && (
          <div className="space-y-4">
            <div className="rounded-lg bg-[#09090b] border border-white/[0.08] p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                  {t('adminOps.colAdvertiser')}
                </span>
                <span className="font-semibold text-white truncate block">
                  {reviewCamp.advertiser_company_name || reviewCamp.advertiser_name || '—'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                  {t('advertiser.colEscrowReserve')}
                </span>
                <span className="font-mono font-bold text-emerald-400">
                  {formatETB(reviewCamp.remaining_budget ?? 0)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                  {t('advertiser.colCpv')}
                </span>
                <span className="font-mono font-bold text-amber-300">
                  {formatETB(reviewCamp.reward_per_view ?? 0)}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase text-zinc-500 block">
                  {lang === 'am' ? 'ርዝመት' : 'Duration'}
                </span>
                <span className="font-mono text-zinc-200">
                  {reviewCamp.duration_seconds || 30}s
                </span>
              </div>
            </div>

            <div className="rounded-lg bg-black border border-white/[0.08] overflow-hidden">
              {reviewVideoLoading ? (
                <p className="text-xs font-mono text-zinc-400 p-8 text-center">
                  {t('admin.reviewAdVideoLoading')}
                </p>
              ) : reviewVideoError ? (
                <p className="text-xs font-mono text-rose-300 p-6 text-center">
                  {reviewVideoError}
                </p>
              ) : reviewStreamUrl ? (
                <video
                  controls
                  playsInline
                  preload="metadata"
                  src={reviewStreamUrl}
                  className="w-full max-h-80 bg-black"
                />
              ) : (
                <p className="text-xs text-zinc-500 p-6 text-center">
                  {t('common.noData')}
                </p>
              )}
            </div>

            <div className="pt-2 border-t border-white/[0.08] space-y-3">
              <TextInput
                label={t('admin.reviewAdRejectReasonLabel')}
                placeholder={t('admin.reviewAdRejectReasonPlaceholder')}
                value={reviewReason}
                onChange={(e) => setReviewReason(e.target.value)}
              />

              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setReviewCamp(null);
                    setReviewStreamUrl('');
                    setReviewVideoError('');
                    setReviewReason('');
                  }}
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  loading={reviewBusy}
                  disabled={reviewBusy || reviewReason.trim().length < 4}
                  onClick={() => handleSubmitReview('reject')}
                >
                  {t('admin.reviewAdRejectBtn')}
                </Button>
                <Button
                  type="button"
                  variant="primary"
                  loading={reviewBusy}
                  disabled={reviewBusy}
                  onClick={() => handleSubmitReview('approve')}
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold"
                >
                  {t('admin.reviewAdApproveBtn')}
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
