import React from 'react';
import CampaignCard from './CampaignCard';
import { Spinner } from '@/shared/ui';

export default function CampaignFeedList({ campaigns = [], loading, onSelectCampaign }) {
  if (loading) {
    return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {campaigns.map((c) => (
        <CampaignCard key={c.id} campaign={c} onWatch={onSelectCampaign} />
      ))}
    </div>
  );
}
