import React from 'react';
import { Badge, Button } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

export default function CampaignCard({ campaign, onWatch }) {
  if (!campaign) return null;

  const reward = campaign.reward_per_view ?? campaign.reward_amount ?? 2.50;
  const status = campaign.status || 'active';

  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between">
      <div>
        <div className="flex justify-between items-start gap-2 mb-3">
          <h3 className="font-semibold text-lg text-gray-900 line-clamp-2">
            {campaign.title}
          </h3>
          <Badge variant="success">+{formatETB(reward)}</Badge>
        </div>

        <p className="text-xs text-gray-500 mb-2">Verified 30s Brand Story</p>

        <div className="flex items-center gap-2 mb-4 text-xs text-gray-500">
          <span className="capitalize px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
            {status}
          </span>
          {campaign.remaining_budget != null && (
            <span>• Budget: {formatETB(campaign.remaining_budget)}</span>
          )}
        </div>
      </div>

      <Button onClick={() => onWatch?.(campaign)} className="w-full">
        Watch & Earn
      </Button>
    </div>
  );
}
