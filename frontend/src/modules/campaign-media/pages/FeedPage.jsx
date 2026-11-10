import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CampaignCard from '../components/CampaignCard';
import CampaignCreateModal from '../components/CampaignCreateModal';
import { useCampaignFeed } from '../hooks/useCampaignFeed';
import { createCampaignApi } from '../api/campaignApi';
import { useAuth } from '@/modules/auth-identity';
import { useToast } from '@/shared/hooks';
import { Button } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

export default function FeedPage() {
  const navigate = useNavigate();
  const { campaigns, loading, error, refetch } = useCampaignFeed();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'high' | 'short'
  const [searchQuery, setSearchQuery] = useState('');

  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';

  const handleCreateCampaign = async (payload) => {
    setCreateLoading(true);
    try {
      const res = await createCampaignApi(payload);
      const checkoutUrl = res?.checkout_url || res?.data?.checkout_url;
      setIsCreateModalOpen(false);
      refetch();

      if (checkoutUrl) {
        showToast('Campaign drafted! Redirecting to escrow checkout...', 'info');
        window.open(checkoutUrl, '_blank', 'noopener,noreferrer');
      } else {
        showToast('Campaign launched successfully!', 'success');
      }
    } catch (err) {
      console.error('Failed to create campaign:', err);
      showToast(err?.response?.data?.message || 'Failed to create campaign.', 'error');
    } finally {
      setCreateLoading(false);
    }
  };

  const handleWatchCampaign = (campaign) => {
    navigate(`/watch/${campaign.id}`);
  };

  const filteredCampaigns = campaigns.filter((c) => {
    const matchesSearch = c.title?.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;

    if (activeFilter === 'high') {
      const reward = Number(c.reward_per_view ?? c.reward_amount ?? 0);
      return reward >= 3.0;
    }
    if (activeFilter === 'short') {
      const duration = Number(c.duration_seconds ?? 30);
      return duration <= 30;
    }
    return true;
  });

  const totalPool = campaigns.reduce((acc, c) => acc + (Number(c.remaining_budget) || 0), 0);

  return (
    <div className="space-y-6">
      {/* Clean Minimalist Hero Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <h1 className="text-2xl font-black text-slate-950 tracking-tight">
            Rewarded Ad Feed
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Watch verified video promotions, answer the 15-second recall check, and earn real ETB.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={refetch}
            disabled={loading}
            loading={loading}
          >
            ↻ Refresh
          </Button>

          {isAdvertiser && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsCreateModalOpen(true)}
              className="font-bold"
            >
              + Create Campaign
            </Button>
          )}
        </div>
      </div>

      {/* Quick Metrics Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Active Campaigns
          </span>
          <span className="text-xl font-black text-slate-900 mt-0.5 block">
            {campaigns.length}
          </span>
        </div>

        <div className="p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Total Escrow Pool
          </span>
          <span className="text-xl font-black text-emerald-600 mt-0.5 block">
            {formatETB(totalPool)}
          </span>
        </div>

        <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
            Cashout Gate
          </span>
          <span className="text-xl font-black text-slate-900 mt-0.5 block">
            100 ETB
          </span>
        </div>
      </div>

      {/* Search & Filter Pills */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 pointer-events-none text-xs">
            🔍
          </span>
          <input
            type="text"
            placeholder="Search campaigns by brand or keyword..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white placeholder-slate-400 transition"
          />
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {[
            { id: 'all', label: 'All Ads' },
            { id: 'high', label: 'High Reward (> 3 ETB)' },
            { id: 'short', label: 'Short Ads (≤ 30s)' },
          ].map((pill) => (
            <button
              key={pill.id}
              onClick={() => setActiveFilter(pill.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                activeFilter === pill.id
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {/* Loading State: Clean Skeletons */}
      {loading && (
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
      )}

      {/* Feed Cards Grid */}
      {!loading && filteredCampaigns.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredCampaigns.map((campaign) => (
            <CampaignCard
              key={campaign.id}
              campaign={campaign}
              onWatch={handleWatchCampaign}
            />
          ))}
        </div>
      )}

      {/* Clean Empty State */}
      {!loading && filteredCampaigns.length === 0 && (
        <div className="max-w-md mx-auto text-center py-16 px-4 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center text-xl mx-auto">
            📺
          </div>
          <h3 className="text-base font-bold text-slate-900">No campaigns found</h3>
          <p className="text-xs text-slate-500">
            {searchQuery
              ? `No campaigns match "${searchQuery}". Try a different keyword.`
              : 'There are currently no active ad campaigns available in your region. Check back shortly.'}
          </p>
          {searchQuery && (
            <Button variant="secondary" size="sm" onClick={() => setSearchQuery('')}>
              Clear Search
            </Button>
          )}
        </div>
      )}

      {/* Campaign Create Modal */}
      <CampaignCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateCampaign}
        loading={createLoading}
      />
    </div>
  );
}
