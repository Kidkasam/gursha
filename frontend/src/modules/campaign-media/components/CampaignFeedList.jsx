import React from 'react';
import CampaignCard from './CampaignCard';
import { Spinner } from '@/shared/ui';

export default function CampaignFeedList({ campaigns = [], loading, onSelectCampaign }) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-16 gap-3">
        <Spinner size="lg" />
        <p className="text-sm text-gray-500">Loading active ad campaigns...</p>
      </div>
    );
  }

  if (!campaigns || campaigns.length === 0) {
    return (
      <div className="text-center py-16 px-4 rounded-xl border border-dashed border-gray-200 bg-gray-50/60">
        <div className="text-4xl mb-3">🎬</div>
        <h3 className="text-base font-semibold text-gray-900 mb-1">No Active Campaigns</h3>
        <p className="text-sm text-gray-500 max-w-sm mx-auto">
          There are currently no sponsored video campaigns available. Check back soon for new rewarded ads!
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {campaigns.map((c) => (
        <CampaignCard key={c.id} campaign={c} onWatch={onSelectCampaign} />
      ))}
    </div>
  );
}
