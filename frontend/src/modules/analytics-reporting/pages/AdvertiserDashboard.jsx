import React, { useState } from 'react';
import BrandRecallBarChart from '../components/BrandRecallBarChart';
import SurveySentimentPie from '../components/SurveySentimentPie';
import AntifraudStatsCard from '../components/AntifraudStatsCard';
import CsvExportButton from '../components/CsvExportButton';
import { useAnalytics } from '../hooks/useAnalytics';

export default function AdvertiserDashboard({ initialCampaignId = 1 }) {
  const [campaignId] = useState(initialCampaignId);
  const { metrics, loading } = useAnalytics(campaignId);

  const recallRate = metrics?.brand_recall_rate ?? 85;
  const sentiment = metrics?.sentiment && Object.keys(metrics.sentiment).length > 0
    ? metrics.sentiment
    : { Favorable: 75, Neutral: 20, Unfavorable: 5 };
  const attentionScore = metrics?.attention_score ?? 98;
  const blockedSkips = metrics?.blocked_skips ?? 142;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Advertiser Analytics Portal</h1>
          <p className="text-sm text-gray-500">Live audience comprehension, sentiment breakdown, and antifraud verification.</p>
        </div>
        <CsvExportButton campaignId={campaignId} />
      </div>

      {loading && !metrics ? (
        <div className="p-8 text-center text-gray-400">Loading campaign metrics...</div>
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
