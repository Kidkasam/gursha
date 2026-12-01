import React, { useState, useEffect, useMemo } from 'react';
import CsvExportButton from '../components/CsvExportButton';
import { useAnalytics } from '../hooks/useAnalytics';
import { useManagedCampaigns, CampaignCreateModal, CampaignTopUpModal } from '@/modules/campaign-media';
import { formatETB } from '@/shared/utils';
import { useToast } from '@/shared/hooks';
import {
  Button,
  KpiSparklineCard,
  SmoothAreaTrendChart,
  DonutSplitChart,
  ProportionalBarList,
  FunnelProgressCard,
  ConcentricRadialRings,
  StatusPill,
  IconPlay,
  IconCoins,
  IconShieldCheck,
  IconCheck,
  IconRefresh,
} from '@/shared/ui';

const TIME_RANGES = [
  { label: '7d', days: 7 },
  { label: '30d', days: 30 },
  { label: '90d', days: 90 },
];

export default function AdvertiserDashboard({ initialCampaignId = null }) {
  const {
    campaigns,
    loading: campaignsLoading,
    updatingId,
    refetch: refetchCampaigns,
    toggleStatus,
  } = useManagedCampaigns();
  const { showToast } = useToast();

  const [selectedCampaignId, setSelectedCampaignId] = useState(initialCampaignId);
  const [days, setDays] = useState(30);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isTopUpModalOpen, setIsTopUpModalOpen] = useState(false);

  // Auto-select first available campaign if none selected
  useEffect(() => {
    if (!selectedCampaignId && campaigns && campaigns.length > 0) {
      setSelectedCampaignId(campaigns[0].id);
    }
  }, [campaigns, selectedCampaignId]);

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
  const rawSeries = Array.isArray(metrics?.time_series) ? metrics.time_series : [];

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

  const handleToggleCampaignStatus = async (camp) => {
    const nextStatus = camp.status === 'active' ? 'paused' : 'active';
    try {
      await toggleStatus(camp.id, nextStatus);
      showToast(
        `Campaign "${camp.title}" ${nextStatus === 'active' ? 'activated' : 'paused'}.`,
        'success'
      );
    } catch (err) {
      showToast(
        err?.response?.data?.message || 'Unable to update campaign status.',
        'error'
      );
    }
  };

  // Real time-series buckets directly from Laravel SQL queries
  const campaignTrendSeries = useMemo(() => {
    const pointsSource =
      rawSeries.length > 0
        ? rawSeries
        : [{ label: 'Now', views: 0, completed_views: 0, quiz_passed: 0, recall_rate: 0, spend_etb: 0 }];

    return [
      {
        id: 'completions',
        label: 'Verified Completions',
        unitSuffix: ' views',
        tone: 'emerald',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.completed_views || 0),
        })),
      },
      {
        id: 'recall',
        label: 'Recall Passes',
        unitSuffix: ' passed',
        tone: 'cyan',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.quiz_passed || 0),
        })),
      },
      {
        id: 'spend',
        label: 'Verified Spend',
        unitSuffix: ' ETB',
        tone: 'amber',
        points: pointsSource.map((b) => ({
          label: b.label,
          value: Number(b.spend_etb || 0),
        })),
      },
    ];
  }, [rawSeries]);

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

  // Sentiment Donut segments (backend returns percentage distribution summing to 100 when populated)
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

  // Real regional city counts from DB (zero static placeholder fallback)
  const regionalItems = useMemo(() => {
    const raw = metrics?.demographics?.cities;
    if (Array.isArray(raw) && raw.length > 0) {
      return raw.map((c) => ({
        label: c.city || c.name || 'Unknown',
        share: Math.round(Number(c.percentage ?? c.share ?? c.views ?? 0)),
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
  }, [metrics]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Global Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            Advertiser Suite · Verified Attention CPV
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Campaign Performance Portal
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Track escrow burn, 100% completion verification, 15s comprehension recall, and intent telemetry.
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
            + New Campaign
          </Button>
        </div>
      </div>

      {/* Row 1: 4 Live-Data Sparkline KPI Cards for Active Campaign */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiSparklineCard
          label="Escrow Remaining"
          value={formatETB(remainingBudget)}
          deltaText={`${escrowRemainingPct}%`}
          subtext={`of ${formatETB(totalBudget)}`}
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
                + Top Up
              </button>
            )
          }
        />

        <KpiSparklineCard
          label="Completed 100% Views"
          value={String(completedViews)}
          deltaText={`${completionPct}%`}
          subtext={`of ${totalViews} initiated`}
          tone="cyan"
          icon={<IconPlay className="w-4 h-4" />}
          series={sparkCompleted}
        />

        <KpiSparklineCard
          label="15s Brand Recall"
          value={`${recallRate}%`}
          deltaText={`${quizPassedCount} passed`}
          subtext="target ≥ 80%"
          deltaPositive={recallRate >= 70}
          tone="blue"
          icon={<IconCheck className="w-4 h-4" />}
          series={sparkRecall}
        />

        <KpiSparklineCard
          label="Verified Attention CPV"
          value={formatETB(rewardPerView)}
          deltaText={`${attentionScore}% score`}
          subtext={`${blockedSkips} skips blocked`}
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
                Campaigns Escrow &amp; Performance
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Select any row to inspect recall rate, regional reach, and verified completion funnel
              </p>
            </div>
            <div className="flex items-center gap-2">
              {activeCampaign && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => refetchMetrics(activeCampaign.id, days)}
                  disabled={metricsLoading}
                  className="bg-[#09090b] border-white/[0.08] text-zinc-300 hover:text-white rounded-lg text-xs"
                >
                  <IconRefresh className="w-3.5 h-3.5" />
                  <span>Sync</span>
                </Button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="min-w-full divide-y divide-white/[0.06] text-xs">
              <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
                <tr>
                  <th className="px-4 py-3">Campaign</th>
                  <th className="px-4 py-3">Escrow Reserve</th>
                  <th className="px-4 py-3">CPV</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                {campaignsLoading && campaigns.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-10 text-center text-zinc-500">
                      Loading campaigns...
                    </td>
                  </tr>
                ) : campaigns.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-10 text-center text-zinc-500">
                      No campaigns created yet. Launch a new campaign to view live recall analytics.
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
                        onClick={() => setSelectedCampaignId(camp.id)}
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
                              <p className="font-semibold text-white truncate max-w-[170px]">
                                {camp.title}
                              </p>
                              <p className="text-[10px] font-mono text-zinc-500">
                                #{camp.id} · {camp.duration_seconds || 30}s{isSelected ? ' · Active' : ''}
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
                            status={camp.status || 'Active'}
                            tone={
                              st === 'active'
                                ? 'emerald'
                                : st === 'paused'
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
                            {canToggle && (
                              <button
                                type="button"
                                disabled={updatingId === camp.id}
                                onClick={() => handleToggleCampaignStatus(camp)}
                                className="text-[11px] font-mono text-zinc-300 hover:text-white px-2 py-1 rounded-md bg-[#09090b] border border-white/[0.08] transition-colors"
                              >
                                {st === 'active' ? 'Pause' : 'Resume'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCampaignId(camp.id);
                                setIsTopUpModalOpen(true);
                              }}
                              className="text-[11px] font-mono font-semibold text-amber-300 hover:text-amber-200 px-2 py-1 rounded-md bg-[#09090b] border border-white/[0.08] hover:border-amber-500/40 transition-colors"
                            >
                              + Top Up
                            </button>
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
          title="Verified Attention Funnel"
          subtitle={
            activeCampaign
              ? `Conversion flow for ${activeCampaign.title}`
              : 'Select a campaign to inspect attention funnel'
          }
          stages={[
            {
              label: 'Streams Initiated',
              valueLabel: String(totalViews),
              percentage: totalViews > 0 ? 100 : 0,
              note: totalViews > 0 ? '100%' : '0%',
            },
            {
              label: '100% Video Completed',
              valueLabel: String(completedViews),
              percentage: completionPct,
              note: `${completionPct}%`,
            },
            {
              label: '15s Recall Quiz Passed',
              valueLabel: String(quizPassedCount),
              percentage: recallRate,
              note: `${recallRate}% recall`,
            },
            {
              label: 'Intent Survey Logged',
              valueLabel: hasSentimentResponses ? 'Active' : 'Pending',
              percentage: hasSentimentResponses ? 100 : 0,
              note: `${activeSentimentThemes} signal${activeSentimentThemes === 1 ? '' : 's'}`,
            },
          ]}
          footerLeft="Zero Waste CPV"
          footerRight={`${blockedSkips} skips blocked`}
        />
      </div>

      {/* Row 3: Live Daily Area Trend Chart (8) + Survey Sentiment Donut (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <SmoothAreaTrendChart
          className="xl:col-span-8"
          title={`Campaign Recall & Completion Trend (${days}d)`}
          subtitle={
            activeCampaign
              ? `Live DB metrics for ${activeCampaign.title} (#${activeCampaign.id})`
              : 'Daily completion & recall performance'
          }
          seriesList={campaignTrendSeries}
        />

        <DonutSplitChart
          className="xl:col-span-4"
          title="Audience Sentiment & Intent"
          subtitle="Post-stream verified viewer answers"
          centerValue={hasSentimentResponses ? '100%' : '0%'}
          centerLabel="Intent Mix"
          segments={sentimentSegments}
          emptyText="No post-quest survey responses yet for this campaign."
        />
      </div>

      {/* Row 4: Real Ethiopian Regional Reach + Concentric Integrity Profile */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ProportionalBarList
          title="Ethiopian Audience Regional Reach"
          subtitle="Live distribution of verified viewers across Ethiopian city hubs"
          items={regionalItems}
          emptyText="No viewer city data recorded for this campaign yet."
          footerLeft="Geographic Targeting"
          footerRight="DB Aggregated"
        />

        <ConcentricRadialRings
          title="Attention Quality & Anti-Cheat"
          subtitle="Playthrough defense layers protecting campaign escrow"
          rings={[
            { label: 'Attention Integrity', percentage: attentionScore, color: '#10b981' },
            { label: '15s Brand Recall', percentage: recallRate, color: '#06b6d4' },
            { label: 'Completion Rate', percentage: completionPct, color: '#3b82f6' },
            { label: 'Escrow Remaining', percentage: escrowRemainingPct, color: '#f59e0b' },
          ]}
          footerLeft={`Blocked Scrub/Mute: ${blockedSkips}`}
          footerRight="Turnstile + Visibility + Quiz"
        />
      </div>

      {/* Campaign Create Modal */}
      <CampaignCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={(createdCampaign) => {
          refetchCampaigns();
          if (createdCampaign?.id) {
            setSelectedCampaignId(createdCampaign.id);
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
    </div>
  );
}
