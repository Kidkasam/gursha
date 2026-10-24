import React from 'react';
import CampaignFeedList from '../components/CampaignFeedList';
import { useCampaignFeed } from '../hooks/useCampaignFeed';

export default function FeedPage() {
  const { campaigns, loading } = useCampaignFeed();

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Available Campaigns</h1>
        <p className="text-sm text-gray-500">Watch verified videos, answer the attention quiz, and earn instant rewards.</p>
      </div>
      <CampaignFeedList campaigns={campaigns} loading={loading} onSelectCampaign={() => {}} />
    </div>
  );
}
