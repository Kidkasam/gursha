import React from 'react';
import { Badge, Button } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

export default function CampaignCard({ campaign, onWatch }) {
  if (!campaign) return null;

  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm hover:shadow-md transition">
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-semibold text-lg text-gray-900">{campaign.title}</h3>
        <Badge variant="success">+{formatETB(campaign.reward_amount || 5)}</Badge>
      </div>
      <p className="text-xs text-gray-500 mb-4">Verified 30s Brand Story</p>
      <Button onClick={() => onWatch(campaign)} className="w-full">
        Watch & Earn
      </Button>
    </div>
  );
}
