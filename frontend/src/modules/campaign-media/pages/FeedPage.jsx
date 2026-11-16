import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CampaignFeedList from '../components/CampaignFeedList';
import CampaignCreateModal from '../components/CampaignCreateModal';
import { useCampaignFeed } from '../hooks/useCampaignFeed';
import { useAuth } from '@/modules/auth-identity';
import { useToast } from '@/shared/hooks';
import { Button, IconPlay, IconSparkles, IconClock, IconShieldCheck } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

export default function FeedPage() {
  const navigate = useNavigate();
  const { campaigns, loading, refetch } = useCampaignFeed();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'high' | 'short'
  const [searchQuery, setSearchQuery] = useState('');
  const [dailyClaimed, setDailyClaimed] = useState(false);

  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';

  const handleWatchCampaign = (campaign) => {
    navigate(`/watch/${campaign.id}`);
  };

  const handleClaimDaily = () => {
    setDailyClaimed(true);
    showToast('🎉 Day 1 Streak Bonus claimed! +1.00 ETB bonus credited to your wallet.', 'success');
  };

  // Find the highest paying campaign for the Featured Offer Banner
  const featuredCampaign = campaigns.length > 0
    ? [...campaigns].sort((a, b) => Number(b.reward_per_view ?? 0) - Number(a.reward_per_view ?? 0))[0]
    : null;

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
    <div className="space-y-6 sm:space-y-8 animate-fade-in">
      {/* ========================================================
          1. FREECASH-STYLE DAILY STREAK LADDER BANNER
          ======================================================== */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-emerald-950/60 to-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/10 text-amber-300 text-[10px] font-bold uppercase tracking-wider border border-amber-400/20">
              <IconSparkles className="w-3 h-3 text-amber-400" />
              <span>Daily Gursha Streak</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
              7-Day Attention Reward Streak
            </h2>
            <p className="text-xs text-slate-400 max-w-md">
              Watch at least 1 ad daily to level up your streak multiplier and unlock the Day 7 Mega Bonus Chest.
            </p>
          </div>

          {/* 7-Day Progression Boxes */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { day: 'D1', reward: '1 ETB', active: true, claimed: dailyClaimed },
              { day: 'D2', reward: '1.5 ETB', active: false },
              { day: 'D3', reward: '2 ETB', active: false },
              { day: 'D4', reward: '2.5 ETB', active: false },
              { day: 'D5', reward: '3 ETB', active: false },
              { day: 'D6', reward: '4 ETB', active: false },
              { day: 'D7', reward: '🎁 10 ETB', active: false, special: true },
            ].map((d, idx) => (
              <div
                key={idx}
                className={`flex flex-col items-center justify-center p-2 rounded-2xl min-w-[54px] border text-center transition-all ${
                  d.active
                    ? d.claimed
                      ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-300 shadow-xs'
                      : 'bg-emerald-600 border-emerald-400 text-white font-black shadow-md shadow-emerald-600/30 animate-pulse'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400'
                }`}
              >
                <span className="text-[10px] font-bold">{d.day}</span>
                <span className="text-[11px] font-black font-mono mt-0.5 whitespace-nowrap">
                  {d.claimed && d.active ? '✓ Done' : d.reward}
                </span>
              </div>
            ))}
          </div>

          {/* Claim Action Button */}
          <div className="shrink-0">
            <Button
              variant={dailyClaimed ? 'secondary' : 'primary'}
              size="sm"
              disabled={dailyClaimed}
              onClick={handleClaimDaily}
              className={`font-black text-xs ${
                dailyClaimed
                  ? 'bg-slate-800 text-slate-400 border-slate-700 cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-black shadow-md shadow-amber-500/30'
              }`}
            >
              {dailyClaimed ? '✓ Claimed Today' : '⚡ Claim Daily Gursha'}
            </Button>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. FEATURED HIGH-PAYING OFFER HERO SPOTLIGHT
          ======================================================== */}
      {featuredCampaign && (
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-5 sm:p-6 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0 text-3xl shadow-inner">
              👑
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                  Featured Top Offer
                </span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1 font-mono">
                  <IconClock className="w-3 h-3 text-emerald-400" />
                  {featuredCampaign.duration_seconds || 30}s Duration
                </span>
              </div>
              <h3 className="text-base sm:text-lg font-black text-white">
                {featuredCampaign.title}
              </h3>
              <p className="text-xs text-slate-400">
                Highest payout available right now. Pass the 15s recall check to instantly receive your Birr.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-800">
            <div className="text-right">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Offer Reward
              </span>
              <span className="text-xl sm:text-2xl font-black text-amber-300 font-mono">
                +{formatETB(featuredCampaign.reward_per_view)}
              </span>
            </div>
            <Button
              variant="primary"
              size="lg"
              onClick={() => handleWatchCampaign(featuredCampaign)}
              className="font-black text-xs px-6 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-950/50"
            >
              Start Offer →
            </Button>
          </div>
        </div>
      )}

      {/* ========================================================
          3. SEARCH, QUICK FILTER PILLS & ACTION CONTROLS
          ======================================================== */}
      <div className="space-y-3 pt-2">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
              <span>Verified Offerwall</span>
              <span className="text-xs font-mono font-bold text-slate-400 bg-slate-900 px-2 py-0.5 rounded-full border border-slate-800">
                {campaigns.length} Active
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Available Escrow Pool: <strong className="text-emerald-400 font-mono">{formatETB(totalPool)}</strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={refetch}
              disabled={loading}
              loading={loading}
              className="bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
            >
              ↻ Refresh Offers
            </Button>

            {isAdvertiser && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreateModalOpen(true)}
                className="font-black text-xs bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-950/40"
              >
                + Create Campaign
              </Button>
            )}
          </div>
        </div>

        {/* Search Bar & Filter Pills Strip */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
          {/* Search Input */}
          <div className="relative flex-1 max-w-sm">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none text-xs">
              🔍
            </span>
            <input
              type="text"
              placeholder="Search offers by brand or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-800 focus:outline-none focus:border-emerald-500 bg-slate-900/90 text-white placeholder-slate-500 transition shadow-inner"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {[
              { id: 'all', label: '🎯 All Offers' },
              { id: 'high', label: '🔥 High Reward (≥ 3 ETB)' },
              { id: 'short', label: '⚡ Quick Watch (≤ 30s)' },
            ].map((pill) => (
              <button
                key={pill.id}
                onClick={() => setActiveFilter(pill.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  activeFilter === pill.id
                    ? 'bg-emerald-600 text-white shadow-md shadow-emerald-950/50 border border-emerald-500/40'
                    : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-850'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================================
          4. CAMPAIGN OFFER CARDS GRID
          ======================================================== */}
      <CampaignFeedList
        campaigns={filteredCampaigns}
        loading={loading}
        onSelectCampaign={handleWatchCampaign}
        onResetFilter={() => {
          setSearchQuery('');
          setActiveFilter('all');
        }}
      />

      {/* Campaign Create Modal (For Advertisers) */}
      <CampaignCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onSuccess={() => {
          refetch();
        }}
      />
    </div>
  );
}
