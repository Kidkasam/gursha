import React from 'react';
import BrandRecallBarChart from '../components/BrandRecallBarChart';
import SurveySentimentPie from '../components/SurveySentimentPie';
import AntifraudStatsCard from '../components/AntifraudStatsCard';
import CsvExportButton from '../components/CsvExportButton';

export default function AdvertiserDashboard() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Advertiser Analytics Portal</h1>
        <CsvExportButton campaignId={1} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <BrandRecallBarChart recallRate={88} />
        <SurveySentimentPie sentiment={{ Favorable: 75, Neutral: 20, Unfavorable: 5 }} />
        <AntifraudStatsCard blockedSkips={142} attentionScore={99} />
      </div>
    </div>
  );
}
