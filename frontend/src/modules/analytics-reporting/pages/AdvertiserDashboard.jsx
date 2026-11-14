import React, { useState, useEffect } from 'react';
import BrandRecallBarChart from '../components/BrandRecallBarChart';
import SurveySentimentPie from '../components/SurveySentimentPie';
import AntifraudStatsCard from '../components/AntifraudStatsCard';
import DemographicsMap from '../components/DemographicsMap';
import CsvExportButton from '../components/CsvExportButton';
import { useAnalytics } from '../hooks/useAnalytics';
import { useCampaignFeed, CampaignCreateModal } from '@/modules/campaign-media';
import { createCampaignApi } from '@/modules/campaign-media/api/campaignApi';
import { formatETB } from '@/shared/utils';
import { Button } from '@/shared/ui';
import { useToast } from '@/shared/hooks';

export default function AdvertiserDashboard({ initialCampaignId = null }) {
  const { campaigns, loading: campaignsLoading, refetch: refetchCampaigns } = useCampaignFeed();
  const [selectedCampaignId, setSelectedCampaignId] = useState(initialCampaignId);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const { showToast } = useToast();

  // Auto-select first available campaign if none selected
  useEffect(() => {
    if (!selectedCampaignId && campaigns && campaigns.length > 0) {
      setSelectedCampaignId(campaigns[0].id);
    }
  }, [campaigns, selectedCampaignId]);

  const activeCampaign = campaigns.find((c) => c.id === selectedCampaignId) || campaigns[0] || null;
  const { metrics, loading: metricsLoading, refetch: refetchMetrics } = useAnalytics(selectedCampaignId);

  const totalViews = Number(metrics?.total_views ?? 0);
  const completedViews = Number(metrics?.completed_views ?? 0);
  const quizPassedCount = Number(metrics?.quiz_passed_count ?? 0);
  const recallRate = Number(metrics?.brand_recall_rate ?? 0);
  const sentiment = metrics?.sentiment ?? {};
  const attentionScore = Number(metrics?.attention_score ?? 100);
  const blockedSkips = Number(metrics?.blocked_skips ?? 0);

  const remainingBudget = Number(activeCampaign?.remaining_budget ?? activeCampaign?.budget ?? 0);
  const rewardPerView = Number(activeCampaign?.reward_per_view ?? 2.5);

  const handleCreateCampaign = async (payload) => {
    setCreateLoading(true);
    try {
      const res = await createCampaignApi(payload);
      const checkoutUrl = res?.checkout_url || res?.data?.checkout_url;
      setIsCreateModalOpen(false);
      refetchCampaigns();

      if (checkoutUrl) {
        showToast('Campaign drafted! Redirecting to escrow checkout...', 'info');
        window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
      } else {
        showToast('Campaign launched successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to create campaign:', err);
      showToast(err?.response?.data?.message || 'Failed to create campaign.', 'error');
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Advertiser Suite
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
              Verified Attention CPV
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-950 tracking-tight">
            Campaign Performance Portal
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time attention analytics, 15-second comprehension recall, and opt-in consumer intent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Campaign Selector Dropdown */}
          {campaigns && campaigns.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-500 font-medium hidden sm:inline">Campaign:</span>
              <select
                value={selectedCampaignId || ''}
                onChange={(e) => setSelectedCampaignId(Number(e.target.value))}
                className="text-xs font-semibold bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-3 py-2 text-slate-800 shadow-xs focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 focus:outline-none transition max-w-[220px] truncate"
              >
                {campaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} (#{c.id})
                  </option>
                ))}
              </select>
            </div>
          )}

          {selectedCampaignId && (
            <CsvExportButton
              campaignId={selectedCampaignId}
              campaignTitle={activeCampaign?.title || 'campaign'}
            />
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsCreateModalOpen(true)}
            className="font-bold"
          >
            + New Campaign
          </Button>
        </div>
      </div>

      {/* Campaign Summary Micro-Header Card */}
      {activeCampaign && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
              📺
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-tight">
                {activeCampaign.title}
              </h2>
              <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                <span>Duration: <strong className="text-slate-700">{activeCampaign.duration_seconds || 30}s</strong></span>
                <span>&bull;</span>
                <span>Reward/View: <strong className="text-emerald-700">{formatETB(rewardPerView)}</strong></span>
                <span>&bull;</span>
                <span className="capitalize text-emerald-600 font-semibold">{activeCampaign.status || 'Active'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4 text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-slate-100">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Escrow Reserve
              </span>
              <span className="text-sm font-black text-slate-900 font-mono">
                {formatETB(remainingBudget)}
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => refetchMetrics(selectedCampaignId)}
              disabled={metricsLoading}
              className="text-xs"
            >
              ↻
            </Button>
          </div>
        </div>
      )}

      {/* Primary KPI Metrics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Total Stream Sessions
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-950">{totalViews}</span>
            <span className="text-[11px] text-slate-500 font-medium">initiated</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Completed 100% Views
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-emerald-600">{completedViews}</span>
            <span className="text-[11px] text-emerald-700 font-semibold">
              {totalViews > 0 ? `${Math.round((completedViews / totalViews) * 100)}% comp` : '0%'}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Comprehension Passes
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-950">{quizPassedCount}</span>
            <span className="text-[11px] text-slate-500 font-mono">
              {recallRate}% recall
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Verified Attention CPV
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-950">{formatETB(rewardPerView)}</span>
            <span className="text-[10px] font-bold uppercase text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              Guaranteed
            </span>
          </div>
        </div>
      </div>

      {/* Visual Analytics Deep Dive Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <BrandRecallBarChart
          recallRate={recallRate}
          passedCount={quizPassedCount}
          totalViews={completedViews || totalViews}
        />
        <SurveySentimentPie sentiment={sentiment} />
        <AntifraudStatsCard
          blockedSkips={blockedSkips}
          attentionScore={attentionScore}
        />
        <DemographicsMap demographics={metrics?.demographics} />
      </div>

      {/* Campaign Create Modal */}
      <CampaignCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateCampaign}
        loading={createLoading}
      />
    </div>
  );
}
