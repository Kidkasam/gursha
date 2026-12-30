import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import CsvExportButton from '../components/CsvExportButton';
import AudienceDemographicsPanel from '../components/AudienceDemographicsPanel';
import ViewerOutcomesReportPanel from '../components/ViewerOutcomesReportPanel';
import { useAnalytics } from '../hooks/useAnalytics';
import {
  useManagedCampaigns,
  CampaignCreateModal,
  CampaignTopUpModal,
  verifyCampaignDepositApi,
} from '@/modules/campaign-media';
import { useTranslation } from '@/shared/i18n';
import { useAuth } from '@/modules/auth-identity';
import { formatETB, formatDate, openSafeExternalUrl } from '@/shared/utils';
import { useToast, useVisibilityPolling } from '@/shared/hooks';
import {
  Button,
  Modal,
  TextInput,
  KpiSparklineCard,
  SmoothAreaTrendChart,
  DonutSplitChart,
  ProportionalBarList,
  FunnelProgressCard,
  ConcentricRadialRings,
  SlidingTabs,
  StatusPill,
  IconPlay,
  IconCoins,
  IconShieldCheck,
  IconCheck,
  IconChevronDown,
  IconRefresh,
} from '@/shared/ui';

const TIME_RANGES = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
];

export default function AdvertiserDashboard({ initialCampaignId = null, section = 'overview' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const handledCallbackRef = useRef('');
  const lastAutoCheckRef = useRef(new Map());
  const {
    campaigns,
    loading: campaignsLoading,
    updatingId,
    refetch: refetchCampaigns,
    toggleStatus,
    closeCampaign,
  } = useManagedCampaigns();
  const { showToast } = useToast();
  const { user } = useAuth();
  const { t, lang } = useTranslation();
  const advertiserVerified = Boolean(user?.advertiser_verified);
  const kybStatus = advertiserVerified ? 'verified' : String(user?.kyb_status || 'unverified').toLowerCase();

  const workspaceSections = useMemo(
    () => [
      { id: 'overview', label: t('nav.overviewAndCampaigns'), path: '/advertiser' },
      { id: 'analytics', label: t('nav.audienceAndRetention'), path: '/advertiser/analytics' },
      { id: 'reports', label: t('nav.sessionReports'), path: '/advertiser/reports' },
    ],
    [t]
  );

  const [selectedCampaignId, setSelectedCampaignId] = useState(() => {
    if (initialCampaignId) return initialCampaignId;
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem('gursha_adv_campaign_id') : null;
    return saved ? Number(saved) : null;
  });
  const [days, setDays] = useState(30);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);
  const [closeModalCampaign, setCloseModalCampaign] = useState(null);
  const [closeReason, setCloseReason] = useState('');
  const [verifyingRef, setVerifyingRef] = useState('');

  useVisibilityPolling(() => {
    refetchCampaigns();
  }, 30000);

  const selectCampaign = (id) => {
    setSelectedCampaignId(id);
    if (typeof window !== 'undefined' && id) {
      sessionStorage.setItem('gursha_adv_campaign_id', String(id));
    }
  };

  // Auto-select first available campaign if none selected or stored ID no longer exists
  useEffect(() => {
    if (!campaigns || campaigns.length === 0) return;
    const exists = selectedCampaignId && campaigns.some((c) => c.id === selectedCampaignId);
    if (!exists) {
      selectCampaign(campaigns[0].id);
    }
  }, [campaigns, selectedCampaignId]);

  // Verify Chapa deposit automatically when redirected back from Chapa Hosted Checkout
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const depositParam = params.get('deposit');
    const ref = params.get('reference');
    if ((depositParam !== 'callback' && depositParam !== 'success') || !ref) return;
    if (handledCallbackRef.current === ref) return;
    handledCallbackRef.current = ref;

    verifyCampaignDepositApi(ref)
      .then((res) => {
        const queued = Boolean(res?.queued_for_review) || res?.data?.status === 'pending_review';
        showToast(
          queued
            ? t('advertiser.pendingReviewModalTitle')
            : lang === 'am'
            ? 'የቻፓ ክፍያ ተረጋግጦ የማስታወቂያው በጀት ነቅቷል!'
            : 'Chapa payment verified and campaign escrow activated!',
          queued ? 'info' : 'success'
        );
        refetchCampaigns();
      })
      .catch((err) => {
        showToast(
          err?.response?.data?.message ||
            (lang === 'am' ? 'ክፍያው በቻፓ ላይ ገና አልተረጋገጠም።' : 'Chapa payment could not be verified yet.'),
          'info'
        );
      })
      .finally(() => {
        navigate(location.pathname, { replace: true });
      });
  }, [location.search, location.pathname, lang, navigate, refetchCampaigns, showToast, t]);

  const checkPendingChapaDeposits = useCallback(async () => {
    const pendingList = campaigns.filter(
      (c) =>
        c?.pending_deposit?.gateway === 'chapa' &&
        c?.pending_deposit?.reference &&
        !String(c?.pending_deposit?.checkout_url || '').includes('mock_checkout=1')
    );

    if (pendingList.length === 0) return;

    const now = Date.now();
    let activatedAny = false;
    let queuedAny = false;

    for (const camp of pendingList) {
      const ref = camp.pending_deposit.reference;
      const lastChecked = lastAutoCheckRef.current.get(ref) || 0;
      if (now - lastChecked < 10000) continue;
      lastAutoCheckRef.current.set(ref, now);

      try {
        const res = await verifyCampaignDepositApi(ref);
        if (res?.queued_for_review || res?.data?.status === 'pending_review') {
          queuedAny = true;
        } else {
          activatedAny = true;
        }
      } catch {
        // Still unpaid on Chapa; keep waiting silently.
      }
    }

    if (activatedAny || queuedAny) {
      showToast(
        queuedAny && !activatedAny
          ? t('advertiser.pendingReviewModalTitle')
          : lang === 'am'
          ? 'የቻፓ ክፍያ ተረጋግጦ የማስታወቂያው በጀት ነቅቷል!'
          : 'Chapa payment verified and campaign escrow activated!',
        queuedAny && !activatedAny ? 'info' : 'success'
      );
      refetchCampaigns();
    }
  }, [campaigns, lang, refetchCampaigns, showToast, t]);

  // Automatically verify completed Chapa Global payments when returning from the Chapa checkout tab
  useEffect(() => {
    checkPendingChapaDeposits();
  }, [checkPendingChapaDeposits]);

  useEffect(() => {
    const onFocusOrVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      checkPendingChapaDeposits();
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [checkPendingChapaDeposits]);

  const handleManualVerifyDeposit = async (pendingDeposit) => {
    if (!pendingDeposit?.reference) return;
    setVerifyingRef(pendingDeposit.reference);
    try {
      const res = await verifyCampaignDepositApi(pendingDeposit.reference);
      const queued = Boolean(res?.queued_for_review) || res?.data?.status === 'pending_review';
      showToast(
        queued
          ? t('advertiser.pendingReviewModalTitle')
          : lang === 'am'
          ? 'የቻፓ ክፍያ ተረጋግጦ የማስታወቂያው በጀት ነቅቷል!'
          : 'Chapa payment verified and campaign escrow activated!',
        queued ? 'info' : 'success'
      );
      await refetchCampaigns();
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          (lang === 'am' ? 'ክፍያው በቻፓ ላይ ገና አልተጠናቀቀም።' : 'Chapa payment is not completed yet.'),
        'info'
      );
    } finally {
      setVerifyingRef('');
    }
  };

  const activeCampaign =
    campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0] || null;
  const { metrics, loading: metricsLoading, refetch: refetchMetrics } = useAnalytics(
    activeCampaign?.id,
    days
  );

  const totalViews = Number(metrics?.total_views ?? 0);
  const completedViews = Number(metrics?.completed_views ?? 0);
  const quizPassedCount = Number(metrics?.quiz_passed_count ?? 0);
  const recallRate = Math.round(Number(metrics?.brand_recall_rate ?? 0));
  const sentiment = metrics?.sentiment ?? {};
  const attentionScore = Math.round(Number(metrics?.attention_score ?? 100));
  const blockedSkips = Number(metrics?.blocked_skips ?? 0);
  const rawSeries = useMemo(
    () => (Array.isArray(metrics?.time_series) ? metrics.time_series : []),
    [metrics?.time_series]
  );

  const ageGroups = Array.isArray(metrics?.demographics?.age_groups)
    ? metrics.demographics.age_groups
    : [];
  const genders = Array.isArray(metrics?.demographics?.genders)
    ? metrics.demographics.genders
    : [];
  const cityBreakdown = useMemo(
    () => (Array.isArray(metrics?.demographics?.city_breakdown) ? metrics.demographics.city_breakdown : []),
    [metrics?.demographics?.city_breakdown]
  );

  const outcomes = metrics?.outcomes ?? {};
  const watchRetention = Array.isArray(metrics?.watch_retention) ? metrics.watch_retention : [];
  const financialSummary = metrics?.financial_summary ?? {};
  const recentSessions = Array.isArray(metrics?.recent_sessions) ? metrics.recent_sessions : [];

  const remainingBudget = Number(
    activeCampaign?.remaining_budget ?? activeCampaign?.budget ?? 0
  );
  const totalBudget = Number(activeCampaign?.budget ?? remainingBudget) || 1;
  const rewardPerView = Number(activeCampaign?.reward_per_view ?? 2.5);
  const completionPct =
    totalViews > 0 ? Math.round((completedViews / totalViews) * 100) : 0;
  const escrowRemainingPct = Math.min(
    100,
    Math.max(0, Math.round((remainingBudget / totalBudget) * 100))
  );
  const wastedSpendAvoided = Number(
    financialSummary?.wasted_spend_avoided ??
      Math.max(0, (totalViews - quizPassedCount) * rewardPerView)
  );

  const handleToggleCampaignStatus = async (camp) => {
    const nextStatus = camp.status === 'active' ? 'paused' : 'active';
    try {
      await toggleStatus(camp.id, nextStatus);
      showToast(
        lang === 'am'
          ? `ማስታወቂያ "${camp.title}" ${nextStatus === 'active' ? 'ነቅቷል' : 'ቆሟል'}።`
          : `Campaign "${camp.title}" ${nextStatus === 'active' ? 'activated' : 'paused'}.`,
        'success'
      );
    } catch (err) {
      showToast(
        err?.response?.data?.message ||
          (lang === 'am' ? 'የማስታወቂያውን ሁኔታ መቀየር አልተቻለም።' : 'Unable to update campaign status.'),
        'error'
      );
    }
  };

  const handleCloseCampaignSubmit = async (e) => {
    e.preventDefault();
    if (!closeModalCampaign) return;
    try {
      const res = await closeCampaign(closeModalCampaign.id, closeReason.trim() || undefined);
      const refunded = Number(res?.refunded_amount ?? 0);
      showToast(
        t('advertiser.closedToast', {
          title: closeModalCampaign.title,
          amount: formatETB(refunded),
        }),
        'success'
      );
      setCloseModalCampaign(null);
      setCloseReason('');
    } catch (err) {
      showToast(err?.response?.data?.message || t('advertiser.closeCampaignErr'), 'error');
    }
  };

  // Real time-series buckets directly from Laravel SQL queries
  const campaignTrendSeries = useMemo(() => {
    const pointsSource =
      rawSeries.length > 0
        ? rawSeries
        : [{ label: lang === 'am' ? 'አሁን' : 'Now', views: 0, completed_views: 0, quiz_passed: 0, recall_rate: 0, spend_etb: 0 }];

    return [
      {
        id: 'completions',
        label: lang === 'am' ? 'የተረጋገጡ እይታዎች' : 'Verified Completions',
        unitSuffix: lang === 'am' ? ' እይታ' : ' views',
        tone: 'emerald',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.completed_views || 0),
        })),
      },
      {
        id: 'recall',
        label: lang === 'am' ? 'ያለፉ ጥያቄዎች' : 'Recall Passes',
        unitSuffix: lang === 'am' ? ' ያለፉ' : ' passed',
        tone: 'cyan',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.quiz_passed || 0),
        })),
      },
      {
        id: 'spend',
        label: t('advertiser.settledSpend'),
        unitSuffix: ` ${t('common.etb')}`,
        tone: 'amber',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.spend_etb || 0),
        })),
      },
    ];
  }, [rawSeries, lang, t]);

  const sparkSpend = useMemo(
    () => (rawSeries.length > 0 ? rawSeries.map((b) => Number(b.spend_etb || 0)) : [0, 0]),
    [rawSeries]
  );
  const sparkCompleted = useMemo(
    () => (rawSeries.length > 0 ? rawSeries.map((b) => Number(b.completed_views || 0)) : [0, 0]),
    [rawSeries]
  );
  const sparkRecall = useMemo(
    () => (rawSeries.length > 0 ? rawSeries.map((b) => Number(b.recall_rate || 0)) : [0, 0]),
    [rawSeries]
  );
  const sparkBlocked = useMemo(
    () => (rawSeries.length > 0 ? rawSeries.map((b) => Number(b.blocked_skips || 0)) : [0, 0]),
    [rawSeries]
  );

  // Sentiment Donut segments
  const sentimentEntries = Object.entries(sentiment || {});
  const sentimentTotal = sentimentEntries.reduce(
    (sum, [, val]) => sum + Number(val || 0),
    0
  );
  const hasSentimentResponses = sentimentTotal > 0;
  const activeSentimentThemes = sentimentEntries.filter(([, val]) => Number(val || 0) > 0).length;

  const sentimentSegments = useMemo(() => {
    return sentimentEntries.map(([label, value]) => {
      const k = label.toLowerCase();
      let color = '#f59e0b';
      if (
        k.includes('favor') ||
        k.includes('yes') ||
        k.includes('likely') ||
        k.includes('pos')
      ) {
        color = '#10b981';
      } else if (
        k.includes('unfavor') ||
        k.includes('no') ||
        k.includes('unlikely') ||
        k.includes('neg')
      ) {
        color = '#f43f5e';
      }
      const pct = Math.round(Number(value || 0));
      return {
        label,
        value: Number(value || 0),
        color,
        valueLabel: `${pct}%`,
      };
    });
  }, [sentimentEntries]);

  // Real regional city counts from DB
  const regionalItems = useMemo(() => {
    if (cityBreakdown.length > 0) {
      return cityBreakdown.map((c) => ({
        label: t(`common.cities.${c.city}`, c.city),
        share: Math.round(Number(c.share || 0)),
        countLabel:
          lang === 'am'
            ? `${c.verified}/${c.views} ተረጋግጧል`
            : `${c.verified}/${c.views} verified`,
      }));
    }
    const raw = metrics?.demographics?.cities;
    if (raw && typeof raw === 'object' && Object.keys(raw).length > 0) {
      const entries = Object.entries(raw);
      const sum = entries.reduce((acc, [, v]) => acc + Number(v || 0), 0) || 1;
      return entries
        .sort(([, a], [, b]) => Number(b || 0) - Number(a || 0))
        .map(([city, count]) => ({
          label: t(`common.cities.${city}`, city),
          share: Math.round((Number(count || 0) / sum) * 100),
          countLabel: t('feed.verifiedCount', { count }),
        }));
    }
    return [];
  }, [metrics, cityBreakdown, t, lang]);

  const sectionHeaderMeta = {
    overview: {
      eyebrow: t('advertiser.eyebrowOverview'),
      title: t('advertiser.titleOverview'),
      subtitle: t('advertiser.subOverview'),
    },
    analytics: {
      eyebrow: t('advertiser.eyebrowAnalytics'),
      title: t('advertiser.titleAnalytics'),
      subtitle: t('advertiser.subAnalytics'),
    },
    reports: {
      eyebrow: t('advertiser.eyebrowReports'),
      title: t('advertiser.titleReports'),
      subtitle: t('advertiser.subReports'),
    },
  };
  const headerMeta = sectionHeaderMeta[section] || sectionHeaderMeta.overview;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Global Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            {headerMeta.eyebrow}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {headerMeta.title}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">{headerMeta.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#111113] border border-white/[0.08]">
            {TIME_RANGES.map((range) => (
              <button
                key={range.label}
                type="button"
                onClick={() => setDays(range.days)}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors ${
                  days === range.days
                    ? 'bg-[#1c1c21] text-white border border-white/[0.1]'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                {lang === 'am' ? `${range.days} ቀን` : range.label}
              </button>
            ))}
          </div>

          {activeCampaign?.id && (
            <CsvExportButton
              campaignId={activeCampaign.id}
              campaignTitle={activeCampaign?.title || 'campaign'}
            />
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
          >
            {t('common.newCampaign')}
          </Button>
        </div>
      </div>

      {/* Focused Workspace Section Switcher + Active Campaign Picker */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <SlidingTabs
          tabs={workspaceSections.map(({ id, label }) => ({ id, label }))}
          activeId={section}
          onChange={(nextId) => {
            const target = workspaceSections.find((s) => s.id === nextId);
            if (target) navigate(target.path);
          }}
        />

        {campaigns.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="advertiser-campaign-select" className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider">
              {t('advertiser.campaignLabel')}
            </label>
            <div className="relative flex-1 sm:flex-none">
              <select
                id="advertiser-campaign-select"
                value={activeCampaign?.id || ''}
                onChange={(e) => selectCampaign(Number(e.target.value))}
                style={{
                  WebkitAppearance: 'none',
                  MozAppearance: 'none',
                  appearance: 'none',
                  backgroundImage: 'none',
                }}
                className="w-full sm:max-w-xs min-h-[40px] sm:min-h-[36px] text-xs font-medium bg-[#111113] border border-white/[0.1] hover:border-white/[0.2] rounded-lg px-3 pr-8 py-1.5 text-white appearance-none focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#111113] text-white">
                    #{c.id} · {c.title}
                  </option>
                ))}
              </select>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2.5 text-zinc-400"
              >
                <IconChevronDown className="w-3.5 h-3.5" />
              </span>
            </div>
            {activeCampaign && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => refetchMetrics(activeCampaign.id, days)}
                disabled={metricsLoading}
                className="bg-[#111113] border-white/[0.08] text-zinc-300 hover:text-white rounded-lg text-xs"
              >
                <IconRefresh className="w-3.5 h-3.5" />
                <span>{t('common.sync')}</span>
              </Button>
            )}
          </div>
        )}
      </div>

      {/* ========================================================
          SECTION 1: OVERVIEW & CAMPAIGNS (/advertiser)
          ======================================================== */}
      {section === 'overview' && (
        <>
          {/* Advertiser Business KYB Verification Banner */}
          {user && !advertiserVerified && (
            <div
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                kybStatus === 'rejected'
                  ? 'border-rose-500/35 bg-rose-500/[0.08]'
                  : 'border-amber-500/35 bg-amber-500/[0.08]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${
                    kybStatus === 'rejected'
                      ? 'bg-rose-500/15 border-rose-500/35 text-rose-300'
                      : 'bg-amber-500/15 border-amber-500/35 text-amber-300'
                  }`}
                >
                  <IconShieldCheck className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">
                    {kybStatus === 'pending'
                      ? t('advertiser.kybBannerPendingTitle')
                      : kybStatus === 'rejected'
                      ? t('advertiser.kybBannerRejectedTitle')
                      : t('advertiser.kybBannerUnverifiedTitle')}
                  </p>
                  <p className="text-[11px] text-zinc-300 mt-0.5 leading-relaxed">
                    {kybStatus === 'pending'
                      ? t('advertiser.kybBannerPendingBody', { tin: user?.tin_number || '—' })
                      : kybStatus === 'rejected'
                      ? t('profile.kybRejectedNote', {
                          reason: user?.kyb_rejection_reason || t('common.rejected'),
                        })
                      : t('advertiser.kybBannerUnverifiedBody')}
                  </p>
                </div>
              </div>
              <Link to="/settings?tab=security#kyb" className="shrink-0">
                <Button
                  size="sm"
                  variant="secondary"
                  className="bg-[#09090b] border-white/[0.14] text-amber-200 hover:text-white rounded-lg text-xs"
                >
                  {t('advertiser.kybOpenSettingsBtn')}
                </Button>
              </Link>
            </div>
          )}

          {/* Row 1: 4 Live-Data Sparkline KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiSparklineCard
              label={t('advertiser.escrowRemaining')}
              value={formatETB(remainingBudget)}
              deltaText={`${escrowRemainingPct}%`}
              subtext={lang === 'am' ? `ከ ${formatETB(totalBudget)}` : `of ${formatETB(totalBudget)}`}
              tone="emerald"
              icon={<IconCoins className="w-4 h-4" />}
              series={sparkSpend}
              action={
                activeCampaign && (
                  <button
                    type="button"
                    onClick={() => setIsTopUpModalOpen(true)}
                    className="text-[11px] font-mono font-semibold text-amber-300 hover:text-amber-200 transition-colors"
                  >
                    {t('common.topUp')}
                  </button>
                )
              }
            />

            <KpiSparklineCard
              label={t('advertiser.verifiedPassesVsViews')}
              value={`${quizPassedCount} / ${totalViews}`}
              deltaText={`${completionPct}%`}
              subtext={
                lang === 'am'
                  ? `${completedViews} 100% ተመልክተዋል`
                  : `${completedViews} completed 100%`
              }
              tone="cyan"
              icon={<IconPlay className="w-4 h-4" />}
              series={sparkCompleted}
            />

            <KpiSparklineCard
              label={t('advertiser.brandRecall15s')}
              value={`${recallRate}%`}
              deltaText={
                lang === 'am' ? `${quizPassedCount} አልፈዋል` : `${quizPassedCount} passed`
              }
              subtext={
                lang === 'am'
                  ? `${Math.max(0, completedViews - quizPassedCount)} ወድቀዋል`
                  : `${Math.max(0, completedViews - quizPassedCount)} missed quiz`
              }
              deltaPositive={recallRate >= 70}
              tone="blue"
              icon={<IconCheck className="w-4 h-4" />}
              series={sparkRecall}
            />

            <KpiSparklineCard
              label={t('advertiser.wastedSpendAvoided')}
              value={formatETB(wastedSpendAvoided)}
              deltaText={`${attentionScore}%`}
              subtext={`${lang === 'am' ? 'ክፍያ/እይታ' : 'CPV'} ${formatETB(rewardPerView)}`}
              tone="amber"
              icon={<IconShieldCheck className="w-4 h-4" />}
              series={sparkBlocked}
            />
          </div>

          {/* Row 2: Managed Campaigns Table (8) + Attention Funnel (4) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-8 rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden flex flex-col">
              <div className="px-5 py-4 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-white tracking-tight">
                    {t('advertiser.campaignsTableTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t('advertiser.campaignsTableSub')}
                  </p>
                </div>
                <span className="text-[11px] font-mono text-zinc-400">
                  {lang === 'am'
                    ? `${campaigns.length} ማስታወቂያ`
                    : `${campaigns.length} campaign${campaigns.length === 1 ? '' : 's'}`}
                </span>
              </div>

              <div className="overflow-x-auto flex-1">
                <table className="min-w-full divide-y divide-white/[0.06] text-xs">
                  <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
                    <tr>
                      <th className="px-4 py-3">{t('advertiser.colCampaignSchedule')}</th>
                      <th className="px-4 py-3">{t('advertiser.colEscrowReserve')}</th>
                      <th className="px-4 py-3">{t('advertiser.colCpv')}</th>
                      <th className="px-4 py-3">{t('advertiser.colStatus')}</th>
                      <th className="px-4 py-3 text-right">{t('advertiser.colControls')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                    {campaignsLoading && campaigns.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-4 py-10 text-center text-zinc-500">
                          {t('common.loading')}
                        </td>
                      </tr>
                    ) : campaigns.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="px-4 py-10 text-center text-zinc-500">
                          {t('common.noData')}
                        </td>
                      </tr>
                    ) : (
                      campaigns.map((camp) => {
                        const isSelected = activeCampaign?.id === camp.id;
                        const rem = Number(camp.remaining_budget ?? camp.budget ?? 0);
                        const bud = Number(camp.budget ?? rem) || 1;
                        const pctLeft = Math.min(100, Math.max(0, Math.round((rem / bud) * 100)));
                        const st = String(camp.status || 'active').toLowerCase();
                        const canToggle = st === 'active' || st === 'paused';

                        return (
                          <tr
                            key={camp.id}
                            onClick={() => selectCampaign(camp.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-emerald-500/[0.07]' : 'hover:bg-white/[0.02]'
                            }`}
                          >
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    isSelected ? 'bg-emerald-400' : 'bg-zinc-600'
                                  }`}
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold text-white truncate max-w-[180px]">
                                    {camp.title}
                                  </p>
                                  <p className="text-[10px] font-mono text-zinc-500 truncate max-w-[230px]">
                                    #{camp.id} · {camp.duration_seconds || 30}s
                                    {camp.completed_at
                                      ? ` · ${t('advertiser.endsLabel', { date: formatDate(camp.completed_at) })}`
                                      : ` · ${t('advertiser.alwaysOn')}`}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 min-w-[125px]">
                              <div className="space-y-1">
                                <div className="flex justify-between font-mono text-[11px] gap-2">
                                  <span className="text-white font-semibold whitespace-nowrap">
                                    {formatETB(rem)}
                                  </span>
                                  <span className="text-zinc-500">{pctLeft}%</span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-emerald-500"
                                    style={{ width: `${pctLeft}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono font-semibold text-amber-300 whitespace-nowrap">
                              {formatETB(camp.reward_per_view ?? 2.5)}
                            </td>
                            <td className="px-4 py-3">
                              <StatusPill
                                status={t(`common.${st}`, camp.status || 'Active')}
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
                            <td
                              className="px-4 py-3 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="inline-flex items-center gap-1.5">
                                {camp.pending_deposit?.gateway === 'chapa' && (
                                  <>
                                    {camp.pending_deposit.checkout_url && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (!openSafeExternalUrl(camp.pending_deposit.checkout_url)) {
                                            showToast(
                                              lang === 'am'
                                                ? 'ያልተፈቀደ ወይም ደህንነቱ ያልተጠበቀ የክፍያ አድራሻ ነው።'
                                                : 'Invalid or unsafe checkout URL blocked.',
                                              'error'
                                            );
                                          }
                                        }}
                                        className="text-[11px] font-mono font-semibold text-emerald-300 hover:text-emerald-200 px-2 py-1 rounded-md bg-emerald-500/10 border border-emerald-500/30 transition-colors"
                                      >
                                        {t('advertiser.payChapaBtn')}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={verifyingRef === camp.pending_deposit.reference}
                                      onClick={() => handleManualVerifyDeposit(camp.pending_deposit)}
                                      className="text-[11px] font-mono font-semibold text-cyan-300 hover:text-cyan-200 px-2 py-1 rounded-md bg-[#09090b] border border-cyan-500/35 disabled:opacity-50 transition-colors"
                                    >
                                      {verifyingRef === camp.pending_deposit.reference
                                        ? t('common.saving')
                                        : t('advertiser.verifyChapaBtn')}
                                    </button>
                                  </>
                                )}
                                {canToggle && (
                                  <button
                                    type="button"
                                    disabled={updatingId === camp.id}
                                    onClick={() => handleToggleCampaignStatus(camp)}
                                    className="text-[11px] font-mono text-zinc-300 hover:text-white px-2 py-1 rounded-md bg-[#09090b] border border-white/[0.08] transition-colors"
                                  >
                                    {st === 'active' ? t('common.pause') : t('common.resume')}
                                  </button>
                                )}
                                {st !== 'completed' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        selectCampaign(camp.id);
                                        setIsTopUpModalOpen(true);
                                      }}
                                      className="text-[11px] font-mono font-semibold text-amber-300 hover:text-amber-200 px-2 py-1 rounded-md bg-[#09090b] border border-white/[0.08] hover:border-amber-500/40 transition-colors"
                                    >
                                      {t('common.topUp')}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={updatingId === camp.id}
                                      onClick={() => {
                                        setCloseModalCampaign(camp);
                                        setCloseReason('');
                                      }}
                                      className="text-[11px] font-mono text-rose-300 hover:text-rose-200 px-2 py-1 rounded-md bg-[#09090b] border border-white/[0.08] hover:border-rose-500/40 transition-colors"
                                    >
                                      {t('advertiser.closeBtn')}
                                    </button>
                                  </>
                                )}
                                {st === 'completed' && Number(camp.refunded_amount || 0) > 0 && (
                                  <span className="text-[10px] font-mono text-emerald-400">
                                    {t('advertiser.refundedTag', { amount: formatETB(camp.refunded_amount) })}
                                  </span>
                                )}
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

            {/* Verified Attention Funnel */}
            <FunnelProgressCard
              className="xl:col-span-4"
              title={t('advertiser.attentionFunnelTitle')}
              subtitle={
                activeCampaign
                  ? activeCampaign.title
                  : lang === 'am'
                  ? 'የትኩረት ደረጃን ለማየት ማስታወቂያ ይምረጡ'
                  : 'Select a campaign to inspect attention funnel'
              }
              stages={[
                {
                  label: lang === 'am' ? 'የተጀመሩ እይታዎች' : 'Streams Initiated',
                  valueLabel: String(totalViews),
                  percentage: totalViews > 0 ? 100 : 0,
                  note: totalViews > 0 ? '100%' : '0%',
                },
                {
                  label: lang === 'am' ? '100% የተጠናቀቁ' : '100% Video Completed',
                  valueLabel: String(completedViews),
                  percentage: completionPct,
                  note: `${completionPct}%`,
                },
                {
                  label: lang === 'am' ? 'የ15 ሰከንድ ጥያቄ ያለፉ' : '15s Recall Quiz Passed',
                  valueLabel: String(quizPassedCount),
                  percentage: recallRate,
                  note: lang === 'am' ? `${recallRate}% ትውስታ` : `${recallRate}% recall`,
                },
                {
                  label: lang === 'am' ? 'የአስተያየት ቅጽ' : 'Intent Survey Logged',
                  valueLabel: hasSentimentResponses
                    ? t('common.active')
                    : t('common.pending'),
                  percentage: hasSentimentResponses ? 100 : 0,
                  note: lang === 'am' ? `${activeSentimentThemes} ምልክት` : `${activeSentimentThemes} signal${activeSentimentThemes === 1 ? '' : 's'}`,
                },
              ]}
              footerLeft={lang === 'am' ? 'ዜሮ ብክነት ክፍያ' : 'Zero Waste CPV'}
              footerRight={
                lang === 'am' ? `${blockedSkips} ማሳለፎች ታግደዋል` : `${blockedSkips} skips blocked`
              }
            />
          </div>

          {/* Row 3: Live Daily Area Trend Chart (8) + Survey Sentiment Donut (4) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <SmoothAreaTrendChart
              className="xl:col-span-8"
              title={t('advertiser.trendChartTitle', { days })}
              subtitle={
                activeCampaign
                  ? `${activeCampaign.title} (#${activeCampaign.id})`
                  : lang === 'am'
                  ? 'የዕለት ተዕለት የእይታ እና ትውስታ አፈጻጸም'
                  : 'Daily completion & recall performance'
              }
              seriesList={campaignTrendSeries}
            />

            <DonutSplitChart
              className="xl:col-span-4"
              title={t('advertiser.sentimentTitle')}
              subtitle={t('advertiser.sentimentSub')}
              centerValue={hasSentimentResponses ? '100%' : '0%'}
              centerLabel={lang === 'am' ? 'አስተያየት' : 'Intent Mix'}
              segments={sentimentSegments}
              emptyText={t('common.noData')}
            />
          </div>

          {/* Row 4: Clean Deep-Dive Summary Navigation Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Link
              to="/advertiser/analytics"
              className="group rounded-xl border border-white/[0.08] bg-[#111113] hover:border-emerald-500/35 p-5 flex items-center justify-between gap-4 transition-colors"
            >
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-emerald-400">
                  {t('advertiser.eyebrowAnalytics')}
                </span>
                <h3 className="font-display text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                  {t('advertiser.titleAnalytics')} &rarr;
                </h3>
                <p className="text-xs text-zinc-400">
                  {t('advertiser.subAnalytics')}
                </p>
              </div>
              <div className="text-right shrink-0 font-mono">
                <span className="text-lg font-bold text-white block">{recallRate}%</span>
                <span className="text-[10px] text-zinc-500">
                  {lang === 'am' ? 'ትውስታ' : 'Recall'}
                </span>
              </div>
            </Link>

            <Link
              to="/advertiser/reports"
              className="group rounded-xl border border-white/[0.08] bg-[#111113] hover:border-emerald-500/35 p-5 flex items-center justify-between gap-4 transition-colors"
            >
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-zinc-400">
                  {t('advertiser.eyebrowReports')}
                </span>
                <h3 className="font-display text-base font-bold text-white group-hover:text-emerald-300 transition-colors">
                  {t('advertiser.titleReports')} &rarr;
                </h3>
                <p className="text-xs text-zinc-400">
                  {t('advertiser.subReports')}
                </p>
              </div>
              <div className="text-right shrink-0 font-mono">
                <span className="text-lg font-bold text-white block">{recentSessions.length}</span>
                <span className="text-[10px] text-zinc-500">
                  {lang === 'am' ? 'እይታዎች' : 'Sessions'}
                </span>
              </div>
            </Link>
          </div>
        </>
      )}

      {/* ========================================================
          SECTION 2: AUDIENCE & RETENTION ANALYTICS (/advertiser/analytics)
          ======================================================== */}
      {section === 'analytics' && (
        <>
          <AudienceDemographicsPanel ageGroups={ageGroups} genders={genders} />

          <ViewerOutcomesReportPanel
            campaignTitle={activeCampaign?.title || 'campaign'}
            outcomes={outcomes}
            watchRetention={watchRetention}
            financialSummary={financialSummary}
            recentSessions={recentSessions}
            cityBreakdown={cityBreakdown}
            mode="analytics"
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ProportionalBarList
              title={t('advertiser.regionalReachTitle')}
              subtitle={t('advertiser.regionalReachSub')}
              items={regionalItems}
              emptyText={t('common.noData')}
              footerLeft={lang === 'am' ? 'የከተማ ዒላማ' : 'Geographic Targeting'}
              footerRight={lang === 'am' ? 'የቀጥታ ዳታቤዝ' : 'DB Aggregated'}
            />

            <ConcentricRadialRings
              title={t('advertiser.attentionQualityTitle')}
              subtitle={t('advertiser.attentionQualitySub')}
              rings={[
                {
                  label: lang === 'am' ? 'የትኩረት ጥራት' : 'Attention Integrity',
                  percentage: attentionScore,
                  color: '#10b981',
                },
                {
                  label: t('advertiser.brandRecall15s'),
                  percentage: recallRate,
                  color: '#e4e4e7',
                },
                {
                  label: lang === 'am' ? 'የማጠናቀቅ መጠን' : 'Completion Rate',
                  percentage: completionPct,
                  color: '#a1a1aa',
                },
                {
                  label: t('advertiser.escrowRemaining'),
                  percentage: escrowRemainingPct,
                  color: '#52525b',
                },
              ]}
              footerLeft={
                lang === 'am' ? `የታገዱ ማሳለፎች: ${blockedSkips}` : `Blocked Scrub/Mute: ${blockedSkips}`
              }
              footerRight={lang === 'am' ? 'ክላውድፍሌር + ትኩረት + ጥያቄ' : 'Turnstile + Visibility + Quiz'}
            />
          </div>
        </>
      )}

      {/* ========================================================
          SECTION 3: SESSION AUDIT REPORTS & EXPORTS (/advertiser/reports)
          ======================================================== */}
      {section === 'reports' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <KpiSparklineCard
              label={lang === 'am' ? 'ጠቅላላ የተመዘገቡ እይታዎች' : 'Total Sessions Logged'}
              value={String(totalViews)}
              deltaText={lang === 'am' ? `${completionPct}% ሙሉ` : `${completionPct}% full`}
              subtext={
                lang === 'am'
                  ? `${completedViews} 100% አይተዋል`
                  : `${completedViews} watched 100%`
              }
              tone="cyan"
              icon={<IconPlay className="w-4 h-4" />}
              series={sparkCompleted}
            />
            <KpiSparklineCard
              label={lang === 'am' ? 'የተረጋገጡ እና የተከፈሉ' : 'Verified & Settled'}
              value={String(outcomes?.verified_passed ?? quizPassedCount)}
              deltaText={lang === 'am' ? `${recallRate}% ትውስታ` : `${recallRate}% recall`}
              subtext={lang === 'am' ? 'ለተመልካቾች የተከፈለ' : 'ETB paid to viewers'}
              tone="emerald"
              icon={<IconCheck className="w-4 h-4" />}
              series={sparkRecall}
            />
            <KpiSparklineCard
              label={lang === 'am' ? 'ያልተሟሉ / የታገዱ' : 'Incomplete / Blocked'}
              value={String(
                Number(outcomes?.quiz_failed || 0) +
                  Number(outcomes?.dropped_early || 0) +
                  Number(outcomes?.flagged_anti_cheat || 0)
              )}
              deltaText={
                lang === 'am'
                  ? `${Number(outcomes?.flagged_anti_cheat || 0)} ታግዷል`
                  : `${Number(outcomes?.flagged_anti_cheat || 0)} blocked`
              }
              subtext={lang === 'am' ? 'ከበጀት አልተቀነሰም' : 'not charged to escrow'}
              deltaPositive={false}
              tone="amber"
              icon={<IconShieldCheck className="w-4 h-4" />}
              series={sparkBlocked}
            />
            <KpiSparklineCard
              label={t('advertiser.wastedSpendAvoided')}
              value={formatETB(wastedSpendAvoided)}
              deltaText={lang === 'am' ? 'ዜሮ ብክነት' : 'Zero waste'}
              subtext={`${lang === 'am' ? 'ክፍያ/እይታ' : 'CPV'} ${formatETB(rewardPerView)}`}
              tone="emerald"
              icon={<IconCoins className="w-4 h-4" />}
              series={sparkSpend}
            />
          </div>

          <ViewerOutcomesReportPanel
            campaignTitle={activeCampaign?.title || 'campaign'}
            outcomes={outcomes}
            watchRetention={watchRetention}
            financialSummary={financialSummary}
            recentSessions={recentSessions}
            cityBreakdown={cityBreakdown}
            mode="sessions"
          />
        </>
      )}

      {/* Campaign Create Modal */}
      <CampaignCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        advertiserVerified={advertiserVerified}
        onSuccess={(createdCampaign) => {
          refetchCampaigns();
          if (createdCampaign?.id) {
            selectCampaign(createdCampaign.id);
          }
        }}
      />

      {/* Campaign Top-Up Modal */}
      {activeCampaign && (
        <CampaignTopUpModal
          isOpen={isTopUpModalOpen}
          onClose={() => setIsTopUpModalOpen(false)}
          campaign={activeCampaign}
          onSuccess={() => {
            refetchCampaigns();
            refetchMetrics(activeCampaign.id, days);
          }}
        />
      )}

      {/* Campaign Closure & Unspent Escrow Refund Modal */}
      <Modal
        isOpen={Boolean(closeModalCampaign)}
        onClose={() => setCloseModalCampaign(null)}
        title={t('advertiser.closeCampaignTitle')}
      >
        {closeModalCampaign && (
          <form onSubmit={handleCloseCampaignSubmit} className="space-y-4">
            <p className="text-xs text-zinc-300 leading-relaxed">
              {t('advertiser.closeCampaignBody', {
                title: closeModalCampaign.title,
                amount: formatETB(closeModalCampaign.remaining_budget ?? 0),
              })}
            </p>
            <TextInput
              label={t('advertiser.closeReasonLabel')}
              placeholder={t('advertiser.closeReasonPlaceholder')}
              value={closeReason}
              onChange={(e) => setCloseReason(e.target.value)}
            />
            <div className="flex justify-end gap-2 pt-3 border-t border-white/[0.08]">
              <Button type="button" variant="secondary" onClick={() => setCloseModalCampaign(null)}>
                {t('common.cancel')}
              </Button>
              <Button
                type="submit"
                variant="danger"
                loading={updatingId === closeModalCampaign.id}
              >
                {t('advertiser.confirmCloseBtn')}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
