import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CampaignFeedList from '../components/CampaignFeedList';
import CampaignCreateModal from '../components/CampaignCreateModal';
import { useCampaignFeed } from '../hooks/useCampaignFeed';
import { createCampaignApi } from '../api/campaignApi';
import { useAuth } from '@/modules/auth-identity';
import { useToast } from '@/shared/hooks';
import { Button } from '@/shared/ui';

export default function FeedPage() {
  const navigate = useNavigate();
  const { campaigns, loading, error, refetch } = useCampaignFeed();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all');

  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';

  const handleCreateCampaign = async (payload) => {
    setCreateLoading(true);
    try {
      const res = await createCampaignApi(payload);
      const checkoutUrl = res?.checkout_url || res?.data?.checkout_url;
      setIsCreateModalOpen(false);
      refetch();

      if (checkoutUrl) {
        showToast('Campaign drafted! Opening checkout to fund escrow...', 'info');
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
    if (activeFilter === 'all') return true;
    if (activeFilter === 'high') {
      const reward = Number(c.reward_per_view ?? c.reward_amount ?? 0);
      return reward >= 5.0;
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Authentic Ethiopian Welcome Hero Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 text-white p-6 sm:p-8 overflow-hidden shadow-lg border border-emerald-800/40">
        <div className="absolute right-0 top-0 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 text-emerald-300 text-xs font-bold px-3 py-1 rounded-full border border-emerald-400/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>የሚከፍሉ ማስታወቂያዎች • Rewarded Ads</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
              Turn 30 Seconds of Attention Into Real ETB
            </h1>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Watch verified brand videos, answer a quick 15-second recall quiz, and receive instant payouts directly to your Telebirr or CBE Birr account.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button
              variant="secondary"
              onClick={refetch}
              disabled={loading}
              loading={loading}
              className="bg-white/10 hover:bg-white/20 text-white border border-white/20"
            >
              ↻ Refresh Feed
            </Button>

            {isAdvertiser && (
              <Button
                variant="primary"
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold"
              >
                + New Campaign
              </Button>
            )}
          </div>
        </div>

        {/* Feature Highlights Ticker */}
        <div className="relative z-10 mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Verification</span>
            <span className="font-bold text-amber-300">15s Timed Quiz</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Min Cashout</span>
            <span className="font-bold text-emerald-300">100 ETB Gate</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Supported Payouts</span>
            <span className="font-bold text-white">ቴሌብር &bull; CBE Birr</span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px] uppercase font-semibold">Financial Security</span>
            <span className="font-bold text-teal-300">Double-Entry Ledger</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Counter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              activeFilter === 'all'
                ? 'bg-emerald-700 text-white shadow-xs'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-slate-200'
            }`}
          >
            All Campaigns ({campaigns.length})
          </button>
          <button
            onClick={() => setActiveFilter('high')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
              activeFilter === 'high'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-white text-gray-600 hover:bg-gray-100 border border-slate-200'
            }`}
          >
            High Reward (&ge; 5 ETB)
          </button>
        </div>

        <span className="text-xs font-semibold text-gray-500">
          Showing {filteredCampaigns.length} verified {filteredCampaigns.length === 1 ? 'campaign' : 'campaigns'}
        </span>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-2xl text-sm border border-red-200 flex justify-between items-center">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={refetch}>
            Try Again
          </Button>
        </div>
      )}

      {/* Campaign Grid List */}
      <CampaignFeedList
        campaigns={filteredCampaigns}
        loading={loading}
        onSelectCampaign={handleWatchCampaign}
      />

      {/* Create Campaign Modal (For Advertisers) */}
      <CampaignCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateCampaign}
        loading={createLoading}
      />
    </div>
  );
}
