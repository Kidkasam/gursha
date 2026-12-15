import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Button,
  KpiSparklineCard,
  SmoothAreaTrendChart,
  DonutSplitChart,
  ProportionalBarList,
  FunnelProgressCard,
  ConcentricRadialRings,
  StatusPill,
  IconCoins,
  IconShieldCheck,
  IconZap,
  IconTarget,
  IconRefresh,
  IconCheck,
} from '@/shared/ui';
import { useAdminOverview } from '../hooks/useAnalytics';
import {
  usePayoutQueue,
  PayoutStatusBadge,
  WithdrawalStatus,
  PayoutMethod,
} from '@/modules/payout-disbursement';
import { useTranslation } from '@/shared/i18n';
import { formatETB, formatDate } from '@/shared/utils';
import { useToast, useVisibilityPolling } from '@/shared/hooks';

const TIME_RANGES = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
];

export default function AdminDashboard() {
  const [days, setDays] = useState(30);
  const { overview, loading, refetch } = useAdminOverview(days);
  const {
    queue,
    approveRequest,
    actionInProgressId,
    fetchQueue,
  } = usePayoutQueue('all');
  const { showToast } = useToast();
  const { t, lang } = useTranslation();

  useVisibilityPolling(() => {
    refetch(days);
    fetchQueue('all');
  }, 30000);

  const financials = overview?.financials;
  const telemetry = overview?.telemetry;
  const rawSeries = useMemo(
    () => (Array.isArray(overview?.time_series) ? overview.time_series : []),
    [overview?.time_series]
  );
  const rawRecentEvents = Array.isArray(overview?.recent_events) ? overview.recent_events : [];

  const totalCommitted = Number(financials?.total_committed_budget ?? 0);
  const remainingEscrow = Number(financials?.remaining_escrow_budget ?? 0);
  const consumedSpend = Number(financials?.consumed_ad_spend ?? 0);
  const totalViewerRewards = Number(financials?.total_viewer_rewards ?? 0);
  const totalDisbursed = Number(financials?.total_disbursed ?? 0);
  const pendingDisbursements = Number(financials?.pending_disbursements ?? 0);
  const grossProfit = Number(financials?.gross_profit ?? 0);
  const marginPercentage = Number(financials?.margin_percentage ?? 0);
  const unpaidViewerLiability = Math.max(0, totalViewerRewards - totalDisbursed);

  const activeCampaigns = Number(telemetry?.active_campaigns ?? 0);
  const totalViews = Number(telemetry?.total_views ?? 0);
  const completedViews = Number(telemetry?.completed_views ?? 0);
  const quizPassedCount = Number(telemetry?.quiz_passed_count ?? 0);
  const comprehension = Number(telemetry?.overall_comprehension ?? 0);
  const attentionScore = Number(telemetry?.attention_score ?? 100);
  const blockedSkips = Number(telemetry?.blocked_skips ?? 0);

  const handleQuickApprove = async (id) => {
    try {
      await approveRequest(id);
      await refetch(days);
      showToast(
        lang === 'am' ? `ክፍያ #${id} ጸድቆ ተከፍሏል።` : `Payout #${id} approved and disbursed.`,
        'success'
      );
    } catch (err) {
      showToast(
        err.message || (lang === 'am' ? `ክፍያ #${id}ን ማጽደቅ አልተቻለም።` : `Unable to approve payout #${id}.`),
        'error'
      );
    }
  };

  // Real time-series buckets directly from Laravel SQL queries
  const trendSeries = useMemo(() => {
    const pointsSource =
      rawSeries.length > 0
        ? rawSeries
        : [{ label: lang === 'am' ? 'አሁን' : 'Now', views: 0, completed_views: 0, recall_rate: 0, spend_etb: 0, disbursed_etb: 0 }];

    return [
      {
        id: 'spend',
        label: lang === 'am' ? 'የተመልካች ገቢ' : 'Viewer Rewards Earned',
        unitSuffix: ` ${t('common.etb')}`,
        tone: 'emerald',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.spend_etb || 0),
        })),
      },
      {
        id: 'views',
        label: lang === 'am' ? 'የተረጋገጡ እይታዎች' : 'Verified Views',
        unitSuffix: lang === 'am' ? ' እይታ' : ' views',
        tone: 'cyan',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.completed_views || 0),
        })),
      },
      {
        id: 'recall',
        label: lang === 'am' ? 'የትውስታ መጠን' : 'Recall Rate',
        unitSuffix: '%',
        tone: 'amber',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.recall_rate || 0),
        })),
      },
    ];
  }, [rawSeries, lang, t]);

  const sparkViews = useMemo(
    () => (rawSeries.length > 0 ? rawSeries.map((b) => Number(b.views || 0)) : [0, 0]),
    [rawSeries]
  );
  const sparkCompleted = useMemo(
    () => (rawSeries.length > 0 ? rawSeries.map((b) => Number(b.completed_views || 0)) : [0, 0]),
    [rawSeries]
  );
  const sparkRewards = useMemo(
    () => (rawSeries.length > 0 ? rawSeries.map((b) => Number(b.spend_etb || 0)) : [0, 0]),
    [rawSeries]
  );
  const sparkDisbursed = useMemo(
    () => (rawSeries.length > 0 ? rawSeries.map((b) => Number(b.disbursed_etb || 0)) : [0, 0]),
    [rawSeries]
  );

  // Mathematically exact accounting slices totaling 100% of Committed Escrow (60/30/10 palette)
  const treasurySegments = useMemo(
    () => [
      {
        label: t('admin.activeEscrowPool'),
        value: remainingEscrow,
        color: '#10b981',
        valueLabel: formatETB(remainingEscrow),
      },
      {
        label: lang === 'am' ? 'የመድረክ ህዳግ' : 'Platform Escrow Margin',
        value: grossProfit,
        color: '#e4e4e7',
        valueLabel: formatETB(grossProfit),
      },
      {
        label: lang === 'am' ? 'የተመልካቾች ቀሪ ሂሳብ' : 'Viewer Vault Liabilities',
        value: unpaidViewerLiability,
        color: '#71717a',
        valueLabel: formatETB(unpaidViewerLiability),
      },
      {
        label: lang === 'am' ? 'የተከፈለ ገንዘብ' : 'Disbursed to Rails',
        value: totalDisbursed,
        color: '#3f3f46',
        valueLabel: formatETB(totalDisbursed),
      },
    ],
    [remainingEscrow, grossProfit, unpaidViewerLiability, totalDisbursed, t, lang]
  );

  const recentQueue = useMemo(() => {
    const list = Array.isArray(queue) ? [...queue] : [];
    list.sort((a, b) => {
      if (a.status === WithdrawalStatus.PENDING && b.status !== WithdrawalStatus.PENDING) return -1;
      if (b.status === WithdrawalStatus.PENDING && a.status !== WithdrawalStatus.PENDING) return 1;
      return Number(b.id || 0) - Number(a.id || 0);
    });
    return list.slice(0, 6);
  }, [queue]);

  // Real city breakdown from DB (no hardcoded fake fallback city arrays)
  const regionalItems = useMemo(() => {
    const raw = telemetry?.demographics?.cities;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((c) => {
        const rawCity = c.city || c.name;
        return {
          label: t(`common.cities.${rawCity}`, rawCity),
          share: Math.round(Number(c.percentage ?? c.share ?? 0)),
          countLabel: c.views
            ? lang === 'am'
              ? `${c.views} እይታ`
              : `${c.views} views`
            : undefined,
        };
      });
    }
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
  }, [telemetry, t, lang]);

  const escrowBurnPct =
    totalCommitted > 0 ? Math.round((consumedSpend / totalCommitted) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            {t('admin.eyebrow')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('admin.title')}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            {t('admin.subtitle')}
          </p>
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

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              refetch(days);
              fetchQueue('all');
            }}
            disabled={loading}
            loading={loading}
            className="bg-[#111113] border-white/[0.08] text-zinc-200 hover:text-white hover:bg-[#18181b] rounded-lg"
          >
            <IconRefresh className="w-3.5 h-3.5" />
            <span>{t('common.refresh')}</span>
          </Button>

          <Link to="/admin/payouts">
            <Button
              variant="primary"
              size="sm"
              className="font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
            >
              {t('landing.disbursementQueueBtn')} &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Row 1: 4 Real-Data Sparkline KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiSparklineCard
          label={t('admin.totalCommittedEscrow')}
          value={formatETB(totalCommitted)}
          deltaText={lang === 'am' ? `${activeCampaigns} ንቁ` : `${activeCampaigns} live`}
          subtext={lang === 'am' ? 'ንቁ ማስታወቂያዎች' : 'active campaigns'}
          tone="emerald"
          icon={<IconCoins className="w-4 h-4" />}
          series={sparkViews}
        />

        <KpiSparklineCard
          label={t('admin.activeEscrowPool')}
          value={formatETB(remainingEscrow)}
          deltaText={`${100 - escrowBurnPct}%`}
          subtext={lang === 'am' ? 'ያልተነካ መጠባበቂያ' : 'unspent reserve'}
          tone="cyan"
          icon={<IconShieldCheck className="w-4 h-4" />}
          series={sparkCompleted}
        />

        <KpiSparklineCard
          label={t('admin.consumedAdSpend')}
          value={formatETB(consumedSpend)}
          deltaText={lang === 'am' ? `${marginPercentage}% ህዳግ` : `${marginPercentage}% margin`}
          subtext={lang === 'am' ? `ትርፍ ${formatETB(grossProfit)}` : `profit ${formatETB(grossProfit)}`}
          tone="blue"
          icon={<IconTarget className="w-4 h-4" />}
          series={sparkRewards}
        />

        <KpiSparklineCard
          label={t('admin.viewerCreditsQueue')}
          value={formatETB(totalViewerRewards)}
          deltaText={`${formatETB(pendingDisbursements)}`}
          deltaPositive={pendingDisbursements === 0}
          subtext={lang === 'am' ? 'በመጠባበቂያ ወረፋ' : 'pending in queue'}
          tone="amber"
          icon={<IconZap className="w-4 h-4" />}
          series={sparkDisbursed}
        />
      </div>

      {/* Row 2: Live Daily Trend Chart (8) + Exact Treasury Split Donut (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <SmoothAreaTrendChart
          className="xl:col-span-8"
          title={t('admin.velocityTrendTitle', { days })}
          subtitle={
            lang === 'am'
              ? 'የቀጥታ የሽልማት ብር፣ የተጠናቀቁ እይታዎች እና የ15 ሰከንድ ትውስታ መረጃ'
              : 'Live database aggregation of earned ETB rewards, full completions, and 15s recall accuracy'
          }
          seriesList={trendSeries}
        />

        <DonutSplitChart
          className="xl:col-span-4"
          title={t('admin.treasuryMixTitle')}
          subtitle={t('admin.treasuryMixSub')}
          centerValue={formatETB(totalCommitted).replace(` ${t('common.etb')}`, '').replace(' ETB', '')}
          centerLabel={lang === 'am' ? 'ጠቅላላ ብር' : 'ETB Total'}
          segments={treasurySegments}
        />
      </div>

      {/* Row 3: Live Disbursement Queue Table (8) + Real DB Platform Activity Feed (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-white tracking-tight">
                {t('admin.recentDisbursementTitle')}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {t('admin.recentDisbursementSub')}
              </p>
            </div>
            <Link
              to="/admin/payouts"
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap"
            >
              {t('common.viewAll')} &rarr;
            </Link>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="min-w-full divide-y divide-white/[0.06] text-xs">
              <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
                <tr>
                  <th className="px-5 py-3">{t('auth.demoViewer')}</th>
                  <th className="px-5 py-3">{t('admin.colRail')}</th>
                  <th className="px-5 py-3">{t('admin.colStatus')}</th>
                  <th className="px-5 py-3 text-right">{t('admin.colAmount')}</th>
                  <th className="px-5 py-3 text-right">{t('admin.colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                {recentQueue.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-10 text-center text-zinc-500">
                      {t('admin.noPayoutsFound')}
                    </td>
                  </tr>
                ) : (
                  recentQueue.map((req) => {
                    const isPending = req.status === WithdrawalStatus.PENDING;
                    const methodLabel =
                      req.method === PayoutMethod.TELEBIRR
                        ? lang === 'am'
                          ? 'ቴሌብር'
                          : 'Telebirr'
                        : req.method === PayoutMethod.CBE_BIRR
                        ? lang === 'am'
                          ? 'ሲቢኢ ብር'
                          : 'CBE Birr'
                        : req.method === PayoutMethod.AIRTIME
                        ? lang === 'am'
                          ? 'አየር ሰዓት'
                          : 'Airtime'
                        : req.method;

                    return (
                      <tr key={req.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-white/[0.05] border border-white/[0.08] flex items-center justify-center text-[10px] font-mono font-bold text-zinc-300 shrink-0">
                              #{req.user_id || req.id}
                            </div>
                            <div className="min-w-0">
                              <p className="font-mono font-medium text-white truncate">
                                {req.account_number}
                              </p>
                              <p className="text-[10px] font-mono text-zinc-500">
                                #{req.id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <StatusPill
                            status={methodLabel}
                            tone={
                              req.method === PayoutMethod.TELEBIRR
                                ? 'amber'
                                : req.method === PayoutMethod.CBE_BIRR
                                ? 'purple'
                                : 'emerald'
                            }
                          />
                        </td>
                        <td className="px-5 py-3">
                          <PayoutStatusBadge status={req.status} />
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-semibold text-white whitespace-nowrap">
                          {formatETB(req.amount)}
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          {isPending ? (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleQuickApprove(req.id)}
                              loading={actionInProgressId === req.id}
                              disabled={actionInProgressId !== null}
                              className="text-[11px] font-bold px-2.5 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-md"
                            >
                              {t('common.approve')}
                            </Button>
                          ) : (
                            <Link
                              to="/admin/payouts"
                              className="text-[11px] font-mono text-zinc-500 hover:text-zinc-300"
                            >
                              {t('common.inspect')}
                            </Link>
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

        {/* Real Platform Audit Events Stream */}
        <div className="xl:col-span-4 rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-white tracking-tight">
                {t('admin.recentEventsTitle')}
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">{t('admin.recentEventsSub')}</p>
            </div>
            <Link
              to="/admin/campaigns"
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              {t('nav.campaignsMobile')} &rarr;
            </Link>
          </div>

          {rawRecentEvents.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500 font-mono my-auto">
              {t('common.noData')}
            </div>
          ) : (
            <div className="space-y-3.5 my-auto">
              {rawRecentEvents.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      item.tone === 'rose'
                        ? 'bg-[#09090b] text-rose-400 border-rose-500/25'
                        : item.tone === 'emerald'
                        ? 'bg-[#09090b] text-emerald-400 border-emerald-500/25'
                        : 'bg-[#09090b] text-zinc-300 border-white/[0.08]'
                    }`}
                  >
                    <IconCheck className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-zinc-400 truncate">{item.detail}</p>
                    <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
                      {item.created_at ? formatDate(item.created_at) : t('profile.recentLabel')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 4: Real City Reach + Attention Funnel + Concentric Integrity Rings */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ProportionalBarList
          title={t('advertiser.regionalReachTitle')}
          subtitle={
            lang === 'am' ? 'በከተሞች የተረጋገጡ እይታዎች ስርጭት' : 'Live geographic distribution of verified sessions'
          }
          items={regionalItems}
          emptyText={t('common.noData')}
          footerLeft={lang === 'am' ? 'መልክዓ-ምድር' : 'Geographic Data'}
          footerRight={lang === 'am' ? 'የቀጥታ ዳታቤዝ' : 'DB Aggregated'}
        />

        <FunnelProgressCard
          title={t('admin.attentionFunnelTitle')}
          subtitle={
            lang === 'am' ? 'የማጠናቀቅ እና የማሳለፍ መከላከያ' : 'Playthrough conversion & scrub defense'
          }
          stages={[
            {
              label: lang === 'am' ? 'የተጀመሩ እይታዎች' : 'Streams Initiated',
              valueLabel: String(totalViews),
              percentage: totalViews > 0 ? 100 : 0,
              note: totalViews > 0 ? '100%' : '0%',
            },
            {
              label: lang === 'am' ? '100% የተመለከቱ' : '100% Video Watched',
              valueLabel: String(completedViews),
              percentage: totalViews > 0 ? Math.round((completedViews / totalViews) * 100) : 0,
              note: `${attentionScore}%`,
            },
            {
              label: lang === 'am' ? 'የ15 ሰከንድ ጥያቄ ያለፉ' : '15s Recall Passed',
              valueLabel: String(quizPassedCount),
              percentage: Math.round(comprehension),
              note: lang === 'am' ? `${comprehension}% ትውስታ` : `${comprehension}% recall`,
            },
          ]}
          footerLeft={lang === 'am' ? 'የታገዱ ማሳለፎች' : 'Blocked Scrub / Skips'}
          footerRight={lang === 'am' ? `${blockedSkips} ታግዷል` : `${blockedSkips} intercepted`}
        />

        <ConcentricRadialRings
          title={t('admin.integrityHealthTitle')}
          subtitle={
            lang === 'am' ? 'የስርዓት ጥራት እና የክፍያ ሚዛን' : 'Platform quality & clearinghouse ratios'
          }
          rings={[
            {
              label: lang === 'am' ? 'የትኩረት ጤና' : 'Attention Integrity',
              percentage: attentionScore,
              color: '#10b981',
            },
            {
              label: lang === 'am' ? 'የ15 ሰከንድ ትውስታ' : '15s Recall Accuracy',
              percentage: comprehension,
              color: '#e4e4e7',
            },
            {
              label: lang === 'am' ? 'የበጀት አጠቃቀም' : 'Escrow Utilization',
              percentage: escrowBurnPct,
              color: '#a1a1aa',
            },
            {
              label: lang === 'am' ? 'የህዳግ መጠን' : 'Margin Capture',
              percentage: marginPercentage,
              color: '#52525b',
            },
          ]}
          footerLeft={lang === 'am' ? 'የጥበቃ ደረጃ' : 'Protection Stack'}
          footerRight={lang === 'am' ? 'ክላውድፍሌር + ትኩረት + ጥያቄ' : 'Turnstile + Visibility + Quiz'}
        />
      </div>
    </div>
  );
}
