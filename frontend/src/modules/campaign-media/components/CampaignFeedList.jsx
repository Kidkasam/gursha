import React from 'react';
import CampaignCard from './CampaignCard';
import { Button } from '@/shared/ui';

export default function CampaignFeedList({
  campaigns = [],
  loading = false,
  onSelectCampaign,
  onResetFilter,
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-200/80 bg-white p-4 space-y-3">
            <div className="aspect-video bg-slate-200/80 rounded-xl" />
            <div className="h-4 bg-slate-200/80 rounded-md w-3/4" />
            <div className="h-3 bg-slate-100 rounded-md w-1/2" />
            <div className="h-9 bg-slate-200/80 rounded-xl mt-4" />
          </div>
        ))}
      </div>
    );
  }

  if (!campaigns || campaigns.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-xl mx-auto">
          📺
        </div>
        <h3 className="text-base font-bold text-slate-900">No campaigns found</h3>
        <p className="text-xs text-slate-500">
          There are currently no active ad campaigns matching your filters. Check back shortly for new verified promotions.
        </p>
        {onResetFilter && (
          <Button variant="secondary" size="sm" onClick={onResetFilter}>
            Reset Filters
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
      {campaigns.map((c) => (
        <CampaignCard key={c.id} campaign={c} onWatch={onSelectCampaign} />
      ))}
    </div>
  );
}
