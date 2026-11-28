import React from 'react';
import CampaignCard from './CampaignCard';
import { Button, IconPlay } from '@/shared/ui';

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
          <div key={i} className="rounded-3xl border border-white/[0.06] bg-[#0e121b] p-4 space-y-3">
            <div className="aspect-video bg-white/[0.04] rounded-2xl" />
            <div className="h-4 bg-white/[0.06] rounded-md w-3/4" />
            <div className="h-3 bg-white/[0.04] rounded-md w-1/2" />
            <div className="h-10 bg-white/[0.05] rounded-xl mt-4" />
          </div>
        ))}
      </div>
    );
  }

  if (!campaigns || campaigns.length === 0) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-5 space-y-3 bg-[#0e121b] border border-white/[0.07] rounded-3xl shadow-xl">
        <div className="w-12 h-12 rounded-2xl bg-white/[0.05] border border-white/[0.08] text-emerald-400 flex items-center justify-center mx-auto">
          <IconPlay className="w-5 h-5 fill-current" />
        </div>
        <h3 className="text-base font-black text-white">No active quests found</h3>
        <p className="text-xs text-slate-400">
          There are currently no active ad quests matching your filter criteria. Check back shortly for new verified promotions.
        </p>
        {onResetFilter && (
          <Button
            variant="secondary"
            size="sm"
            onClick={onResetFilter}
            className="bg-white/[0.05] border-white/[0.08] text-slate-200 hover:bg-white/[0.1]"
          >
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
