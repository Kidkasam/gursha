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
import { formatETB, formatDate } from '@/shared/utils';
import { useToast } from '@/shared/hooks';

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

  const financials = overview?.financials;
  const telemetry = overview?.telemetry;
  const rawSeries = Array.isArray(overview?.time_series) ? overview.time_series : [];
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
      showToast(`Payout #${id} approved and disbursed.`, 'success');
    } catch (err) {
      showToast(err.message || `Unable to approve payout #${id}.`, 'error');
    }
  };

  // Real time-series buckets directly from Laravel SQL queries
  const trendSeries = useMemo(() => {
    const pointsSource =
      rawSeries.length > 0
        ? rawSeries
        : [{ label: 'Now', views: 0, completed_views: 0, recall_rate: 0, spend_etb: 0, disbursed_etb: 0 }];

    return [
      {
        id: 'spend',
        label: 'Viewer Rewards Earned',
        unitSuffix: ' ETB',
        tone: 'emerald',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.spend_etb || 0),
        })),
      },
      {
        id: 'views',
        label: 'Verified Views',
        unitSuffix: ' views',
        tone: 'cyan',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.completed_views || 0),
        })),
      },
      {
        id: 'recall',
        label: 'Recall Rate',
        unitSuffix: '%',
        tone: 'amber',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.recall_rate || 0),
        })),
      },
    ];
  }, [rawSeries]);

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

  // Mathematically exact accounting slices totaling 100% of Committed Escrow
  const treasurySegments = useMemo(
    () => [
      {
        label: 'Active Escrow Pool',
        value: remainingEscrow,
        color: '#10b981',
        valueLabel: formatETB(remainingEscrow),
      },
      {
        label: 'Platform Escrow Margin',
        value: grossProfit,
        color: '#3b82f6',
        valueLabel: formatETB(grossProfit),
      },
      {
        label: 'Viewer Vault Liabilities',
        value: unpaidViewerLiability,
        color: '#f59e0b',
        valueLabel: formatETB(unpaidViewerLiability),
      },
      {
        label: 'Disbursed to Rails',
        value: totalDisbursed,
        color: '#06b6d4',
        valueLabel: formatETB(totalDisbursed),
      },
    ],
    [remainingEscrow, grossProfit, unpaidViewerLiability, totalDisbursed]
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
      return raw.map((c) => ({
        label: c.city || c.name,
        share: Math.round(Number(c.percentage ?? c.share ?? 0)),
        countLabel: c.views ? `${c.views} views` : undefined,
      }));
    }
    if (raw && typeof raw === 'object' && Object.keys(raw).length > 0) {
      const entries = Object.entries(raw);
      const sum = entries.reduce((acc, [, v]) => acc + Number(v || 0), 0) || 1;
      return entries
        .sort(([, a], [, b]) => Number(b || 0) - Number(a || 0))
        .map(([city, count]) => ({
          label: city,
          share: Math.round((Number(count || 0) / sum) * 100),
          countLabel: `${count} verified`,
        }));
    }
    return [];
  }, [telemetry]);

  const escrowBurnPct =
    totalCommitted > 0 ? Math.round((consumedSpend / totalCommitted) * 100) : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            Platform Governance · Control Room
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Gursha Platform Control Room
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Real-time escrow parity, anti-cheat telemetry, and live Telebirr/CBE disbursement approvals.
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
                {range.label}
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
            <span>Refresh</span>
          </Button>

          <Link to="/admin/payouts">
            <Button
              variant="primary"
              size="sm"
              className="font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg"
            >
              Disbursement Queue &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Row 1: 4 Real-Data Sparkline KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiSparklineCard
          label="Total Committed Escrow"
          value={formatETB(totalCommitted)}
          deltaText={`${activeCampaigns} live`}
          subtext="active campaigns"
          tone="emerald"
          icon={<IconCoins className="w-4 h-4" />}
          series={sparkViews}
        />

        <KpiSparklineCard
          label="Active Escrow Pool"
          value={formatETB(remainingEscrow)}
          deltaText={`${100 - escrowBurnPct}%`}
          subtext="unspent reserve"
          tone="cyan"
          icon={<IconShieldCheck className="w-4 h-4" />}
          series={sparkCompleted}
        />

        <KpiSparklineCard
          label="Consumed Ad Spend"
          value={formatETB(consumedSpend)}
          deltaText={`${marginPercentage}% margin`}
          subtext={`profit ${formatETB(grossProfit)}`}
          tone="blue"
          icon={<IconTarget className="w-4 h-4" />}
          series={sparkRewards}
        />

        <KpiSparklineCard
          label="Viewer Credits & Queue"
          value={formatETB(totalViewerRewards)}
          deltaText={`${formatETB(pendingDisbursements)}`}
          deltaPositive={pendingDisbursements === 0}
          subtext="pending in queue"
          tone="amber"
          icon={<IconZap className="w-4 h-4" />}
          series={sparkDisbursed}
        />
      </div>

      {/* Row 2: Live Daily Trend Chart (8) + Exact Treasury Split Donut (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <SmoothAreaTrendChart
          className="xl:col-span-8"
          title={`Escrow Velocity & Recall Trend (${days}d)`}
          subtitle="Live database aggregation of earned ETB rewards, full completions, and 15s recall accuracy"
          seriesList={trendSeries}
        />

        <DonutSplitChart
          className="xl:col-span-4"
          title="Escrow & Margin Mix"
          subtitle="Committed escrow accounting breakdown"
          centerValue={formatETB(totalCommitted).replace(' ETB', '')}
          centerLabel="ETB Total"
          segments={treasurySegments}
        />
      </div>

      {/* Row 3: Live Disbursement Queue Table (8) + Real DB Platform Activity Feed (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-white/[0.07] flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-bold text-white tracking-tight">
                Recent Disbursement Queue
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Approve pending Telebirr, CBE Birr, or Airtime payouts directly
              </p>
            </div>
            <Link
              to="/admin/payouts"
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300 transition-colors whitespace-nowrap"
            >
              View all &rarr;
            </Link>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="min-w-full divide-y divide-white/[0.06] text-xs">
              <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
                <tr>
                  <th className="px-5 py-3">Viewer</th>
                  <th className="px-5 py-3">Rail</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                {recentQueue.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-10 text-center text-zinc-500">
                      No payout requests recorded yet.
                    </td>
                  </tr>
                ) : (
                  recentQueue.map((req) => {
                    const isPending = req.status === WithdrawalStatus.PENDING;
                    const methodLabel =
                      req.method === PayoutMethod.TELEBIRR
                        ? 'Telebirr'
                        : req.method === PayoutMethod.CBE_BIRR
                        ? 'CBE Birr'
                        : req.method === PayoutMethod.AIRTIME
                        ? 'Airtime'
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
                                Req #{req.id}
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
                              Approve
                            </Button>
                          ) : (
                            <Link
                              to="/admin/payouts"
                              className="text-[11px] font-mono text-zinc-500 hover:text-zinc-300"
                            >
                              Inspect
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
                Recent Ledger &amp; Payout Events
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">Live database transactions</p>
            </div>
            <Link
              to="/admin/campaigns"
              className="text-xs font-medium text-emerald-400 hover:text-emerald-300"
            >
              Campaigns &rarr;
            </Link>
          </div>

          {rawRecentEvents.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500 font-mono my-auto">
              No ledger or payout events logged yet.
            </div>
          ) : (
            <div className="space-y-3.5 my-auto">
              {rawRecentEvents.map((item) => (
                <div key={item.id} className="flex items-start gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                      item.tone === 'amber'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        : item.tone === 'cyan'
                        ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20'
                        : item.tone === 'rose'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/20'
                        : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                    }`}
                  >
                    <IconCheck className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-zinc-400 truncate">{item.detail}</p>
                    <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
                      {item.created_at ? formatDate(item.created_at) : 'Recent'}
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
          title="Ethiopian Audience Reach"
          subtitle="Live geographic distribution of verified sessions"
          items={regionalItems}
          emptyText="No city sessions recorded yet."
          footerLeft="Geographic Data"
          footerRight="DB Aggregated"
        />

        <FunnelProgressCard
          title="Verification Attention Funnel"
          subtitle="Playthrough conversion & scrub defense"
          stages={[
            {
              label: 'Streams Initiated',
              valueLabel: String(totalViews),
              percentage: totalViews > 0 ? 100 : 0,
              note: totalViews > 0 ? '100%' : '0%',
            },
            {
              label: '100% Video Watched',
              valueLabel: String(completedViews),
              percentage: totalViews > 0 ? Math.round((completedViews / totalViews) * 100) : 0,
              note: `${attentionScore}%`,
            },
            {
              label: '15s Recall Passed',
              valueLabel: String(quizPassedCount),
              percentage: Math.round(comprehension),
              note: `${comprehension}% recall`,
            },
          ]}
          footerLeft="Blocked Scrub / Skips"
          footerRight={`${blockedSkips} intercepted`}
        />

        <ConcentricRadialRings
          title="Integrity & Settlement Health"
          subtitle="Platform quality & clearinghouse ratios"
          rings={[
            { label: 'Attention Integrity', percentage: attentionScore, color: '#10b981' },
            { label: '15s Recall Accuracy', percentage: comprehension, color: '#06b6d4' },
            { label: 'Escrow Utilization', percentage: escrowBurnPct, color: '#3b82f6' },
            { label: 'Margin Capture', percentage: marginPercentage, color: '#f59e0b' },
          ]}
          footerLeft="Protection Stack"
          footerRight="Turnstile + Visibility + Quiz"
        />
      </div>
    </div>
  );
}
