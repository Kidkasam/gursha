import React, { useState, useEffect } from 'react';
import BrandRecallBarChart from '../components/BrandRecallBarChart';
import SurveySentimentPie from '../components/SurveySentimentPie';
import AntifraudStatsCard from '../components/AntifraudStatsCard';
import CsvExportButton from '../components/CsvExportButton';
import { useAnalytics } from '../hooks/useAnalytics';
import { useCampaignFeed } from '@/modules/campaign-media';

export default function AdvertiserDashboard({ initialCampaignId = null }) {
  const { campaigns, loading: campaignsLoading } = useCampaignFeed();
  const [selectedCampaignId, setSelectedCampaignId] = useState(initialCampaignId);

  // Auto-select first available campaign if none selected
  useEffect(() => {
    if (!selectedCampaignId && campaigns && campaigns.length > 0) {
      setSelectedCampaignId(campaigns[0].id);
    }
  }, [campaigns, selectedCampaignId]);

  const { metrics, loading: metricsLoading } = useAnalytics(selectedCampaignId);

  const totalViews = Number(metrics?.total_views ?? 0);
  const recallRate = Number(metrics?.brand_recall_rate ?? 0);
  const sentiment = metrics?.sentiment ?? {};
  const attentionScore = Number(metrics?.attention_score ?? 0);
  const blockedSkips = Number(metrics?.blocked_skips ?? 0);

  return (
    <div className="flex flex-col gap-6">
      {/* Header and Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Advertiser Analytics Portal</h1>
          <p className="text-sm text-gray-500">Live audience comprehension, sentiment breakdown, and antifraud verification.</p>
        </div>

        <div className="flex items-center gap-3">
          {/* Campaign Selector Dropdown */}
          {campaigns && campaigns.length > 0 && (
            <select
              value={selectedCampaignId || ''}
              onChange={(e) => setSelectedCampaignId(Number(e.target.value))}
              className="text-xs font-semibold bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-700 shadow-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
            >
              {campaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title} (#{c.id})
                </option>
              ))}
            </select>
          )}

          {selectedCampaignId && <CsvExportButton campaignId={selectedCampaignId} />}
        </div>
      </div>

      {metricsLoading ? (
        <div className="p-12 text-center text-gray-400 font-medium">Loading campaign metrics...</div>
      ) : totalViews === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl">
            📊
          </div>
          <h3 className="text-base font-bold text-gray-900">No ad views recorded yet</h3>
          <p className="text-xs text-gray-500 max-w-md">
            This campaign has not received viewer playback sessions yet. Once viewers watch your ad and answer the 15-second attention quiz, live brand recall, sentiment, and integrity scores will appear here.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full mt-6 opacity-60">
            <BrandRecallBarChart recallRate={0} />
            <SurveySentimentPie sentiment={{}} />
            <AntifraudStatsCard blockedSkips={0} attentionScore={0} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <BrandRecallBarChart recallRate={recallRate} />
          <SurveySentimentPie sentiment={sentiment} />
          <AntifraudStatsCard blockedSkips={blockedSkips} attentionScore={attentionScore} />
        </div>
      )}
    </div>
  );
}
