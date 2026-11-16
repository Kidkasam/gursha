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
          <div key={i} className="rounded-3xl border border-slate-800 bg-slate-900/80 p-4 space-y-3">
            <div className="aspect-video bg-slate-800/80 rounded-2xl" />
            <div className="h-4 bg-slate-800 rounded-md w-3/4" />
            <div className="h-3 bg-slate-800/60 rounded-md w-1/2" />
            <div className="h-10 bg-slate-800 rounded-xl mt-4" />
          </div>
        ))}
      </div>
    );
  }

  if (!campaigns || campaigns.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4 space-y-3 bg-slate-900/60 border border-slate-800 rounded-3xl">
        <div className="w-12 h-12 rounded-2xl bg-slate-800 text-slate-400 flex items-center justify-center text-xl mx-auto">
          📺
        </div>
        <h3 className="text-base font-bold text-white">No campaigns found</h3>
        <p className="text-xs text-slate-400">
          There are currently no active ad campaigns matching your filters. Check back shortly for new verified promotions.
        </p>
        {onResetFilter && (
          <Button variant="secondary" size="sm" onClick={onResetFilter} className="bg-slate-800 border-slate-700 text-slate-200">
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
