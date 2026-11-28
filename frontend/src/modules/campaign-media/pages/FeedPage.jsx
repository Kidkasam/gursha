import React, { useState } from 'react';
import CampaignFeedList from '../components/CampaignFeedList';
import CampaignCreateModal from '../components/CampaignCreateModal';
import QuestDrawer from '../components/QuestDrawer';
import { useCampaignFeed } from '../hooks/useCampaignFeed';
import { useAuth } from '@/modules/auth-identity';
import { useToast } from '@/shared/hooks';
import {
  Button,
  SpotlightCard,
  SlidingTabs,
  SpinningCounter,
  TextSwap,
  IconSparkles,
  IconClock,
  IconCheck,
  IconSearch,
  IconRefresh,
  IconCrown,
} from '@/shared/ui';

export default function FeedPage() {
  const { campaigns, loading, refetch } = useCampaignFeed();
  const { user } = useAuth();
  const { showToast } = useToast();

  const todayKey = `gursha_streak_claimed_${new Date().toISOString().slice(0, 10)}`;
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeQuest, setActiveQuest] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'high' | 'short'
  const [searchQuery, setSearchQuery] = useState('');
  const [dailyClaimed, setDailyClaimed] = useState(() => {
    try {
      return localStorage.getItem(todayKey) === '1';
    } catch {
      return false;
    }
  });

  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';

  const handleWatchCampaign = (campaign) => {
    setActiveQuest(campaign);
  };

  const handleClaimDaily = () => {
    setDailyClaimed(true);
    try {
      localStorage.setItem(todayKey, '1');
    } catch {
      // Ignore storage failures
    }
    showToast('Day 1 Streak Bonus claimed! Keep watching daily to unlock Day 7 Chest.', 'success');
  };

  const featuredCampaign =
    campaigns.length > 0
      ? [...campaigns].sort(
          (a, b) => Number(b.reward_per_view ?? 0) - Number(a.reward_per_view ?? 0)
        )[0]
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

  const streakDays = [
    { day: 'D1', reward: '1 ETB', active: true, claimed: dailyClaimed },
    { day: 'D2', reward: '1.5 ETB', active: false },
    { day: 'D3', reward: '2 ETB', active: false },
    { day: 'D4', reward: '2.5 ETB', active: false },
    { day: 'D5', reward: '3 ETB', active: false },
    { day: 'D6', reward: '4 ETB', active: false },
    { day: 'D7', reward: '10 ETB', active: false, special: true },
  ];

  const filterTabOptions = [
    { id: 'all', label: 'All Quests' },
    { id: 'high', label: 'High Payout (≥ 3 ETB)' },
    { id: 'short', label: 'Quick (≤ 30s)' },
  ];

  const showRightBento = Boolean(featuredCampaign) || loading;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ========================================================
          1. BENTO HERO ROW (7-Day Streak Rail + Featured Top Quest)
          ======================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: 7-Day Attention Quest Ladder */}
        <SpotlightCard
          glowColor="amber"
          className={`${
            showRightBento ? 'xl:col-span-7' : 'xl:col-span-12'
          } p-5 sm:p-6 bg-gradient-to-br from-[#0e121b] via-emerald-950/20 to-[#0e121b] h-full`}
        >
          <div className="flex flex-col justify-between h-full gap-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/10 text-amber-300 text-[10px] font-black uppercase tracking-wider border border-amber-400/20">
                  <IconSparkles className="w-3 h-3 text-amber-400" />
                  <span>Daily Gursha Streak</span>
                </div>
                <h2 className="text-lg sm:text-xl font-black text-white tracking-tight">
                  7-Day Attention Quest Ladder
                </h2>
                <p className="text-xs text-slate-400 max-w-md">
                  Complete at least 1 verified quest daily to climb the ladder and unlock the Day 7 Mega Chest.
                </p>
              </div>

              <div className="shrink-0">
                <Button
                  variant={dailyClaimed ? 'secondary' : 'primary'}
                  size="sm"
                  disabled={dailyClaimed}
                  onClick={handleClaimDaily}
                  className={`whitespace-nowrap font-black text-xs px-4 py-2.5 rounded-xl ${
                    dailyClaimed
                      ? 'bg-white/[0.05] text-slate-300 border-emerald-500/30 cursor-not-allowed'
                      : 'bg-gradient-to-r from-amber-400 to-yellow-300 hover:from-amber-300 hover:to-yellow-200 text-slate-950 font-black shadow-[0_0_25px_rgba(245,158,11,0.3)]'
                  }`}
                >
                  <TextSwap text={dailyClaimed ? 'Claimed Today' : 'Claim Day 1'} />
                </Button>
              </div>
            </div>

            {/* 7-Column Progression Rail */}
            <div className="relative grid grid-cols-4 sm:grid-cols-7 gap-2">
              <div
                aria-hidden="true"
                className="hidden sm:block absolute left-6 right-6 top-1/2 -translate-y-1/2 h-px bg-white/[0.08] z-0"
              />
              {streakDays.map((d, idx) => (
                <div
                  key={idx}
                  className={`relative z-10 flex flex-col items-center justify-center px-1.5 py-2.5 rounded-2xl border text-center transition-all ${
                    d.active
                      ? d.claimed
                        ? 'bg-emerald-950/90 border-emerald-500/50 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'bg-gradient-to-b from-emerald-500 to-teal-600 border-emerald-300 text-slate-950 font-black shadow-[0_0_24px_rgba(16,185,129,0.35)]'
                      : d.special
                      ? 'bg-[#080a0f] border-amber-500/35 text-amber-300 col-span-2 sm:col-span-1'
                      : 'bg-[#080a0f] border-white/[0.08] text-slate-400'
                  }`}
                >
                  <span className="text-[10px] font-bold flex items-center gap-1">
                    {d.day}
                    {d.claimed && d.active && <IconCheck className="w-2.5 h-2.5 stroke-[3]" />}
                  </span>
                  <span className="text-[11px] font-black font-mono mt-0.5 whitespace-nowrap">
                    {d.claimed && d.active ? 'Done' : d.reward}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </SpotlightCard>

        {/* Right: Featured High-Paying Quest Spotlight */}
        {featuredCampaign ? (
          <SpotlightCard
            glowColor="emerald"
            className="xl:col-span-5 p-5 sm:p-6 bg-gradient-to-br from-[#0e121b] via-[#0f1723] to-[#080a0f] h-full"
          >
            <div className="flex flex-col justify-between h-full gap-5">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500/15 via-[#080a0f] to-[#080a0f] border border-amber-500/30 flex items-center justify-center shrink-0 text-amber-400 shadow-inner">
                  <IconCrown className="w-6 h-6" />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 bg-amber-400/10 px-2.5 py-0.5 rounded-full border border-amber-400/25">
                      Featured Quest
                    </span>
                    <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                      <IconClock className="w-3.5 h-3.5 text-emerald-400" />
                      {featuredCampaign.duration_seconds || 30}s Stream
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-white tracking-tight truncate">
                    {featuredCampaign.title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    Highest active payout. Watch attentively and pass the 15s recall check.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-3.5 border-t border-white/[0.07]">
                <div className="shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Quest Reward
                  </span>
                  <span className="text-2xl font-black text-amber-300 font-mono tabular-nums">
                    <SpinningCounter
                      value={Number(featuredCampaign.reward_per_view) || 0}
                      decimals={2}
                      prefix="+"
                      suffix=" ETB"
                    />
                  </span>
                </div>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleWatchCampaign(featuredCampaign)}
                  className="whitespace-nowrap shrink-0 font-black text-xs px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 shadow-[0_0_25px_rgba(16,185,129,0.3)]"
                >
                  Start Quest →
                </Button>
              </div>
            </div>
          </SpotlightCard>
        ) : (
          loading && (
            <div className="xl:col-span-5 rounded-3xl bg-[#0e121b] border border-white/[0.07] p-6 animate-pulse flex flex-col justify-between gap-4">
              <div className="space-y-2.5">
                <div className="h-4 w-28 rounded bg-white/[0.06]" />
                <div className="h-6 w-3/4 rounded bg-white/[0.08]" />
                <div className="h-3 w-full rounded bg-white/[0.05]" />
              </div>
              <div className="flex justify-between items-center pt-4 border-t border-white/[0.06]">
                <div className="h-8 w-24 rounded bg-white/[0.08]" />
                <div className="h-9 w-28 rounded-xl bg-white/[0.08]" />
              </div>
            </div>
          )
        )}
      </div>

      {/* ========================================================
          2. BENTO QUEST WALL HEADER, SEARCH & SLIDING TABS
          ======================================================== */}
      <div className="space-y-3.5 pt-1">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2.5">
              <span>Quest Offerwall</span>
              <span className="text-[11px] font-mono font-bold text-emerald-300 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                {campaigns.length} Live
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <span>Available Escrow Pool:</span>
              <strong className="text-emerald-400 font-mono tabular-nums">
                <SpinningCounter value={totalPool} decimals={2} suffix=" ETB" />
              </strong>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={refetch}
              disabled={loading}
              loading={loading}
              className="bg-[#0e121b] border-white/[0.08] text-slate-300 hover:text-white hover:bg-[#141926]"
            >
              <IconRefresh className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </Button>

            {isAdvertiser && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsCreateModalOpen(true)}
                className="font-black text-xs bg-emerald-500 hover:bg-emerald-400 text-slate-950 shadow-md shadow-emerald-500/20"
              >
                + Launch Campaign
              </Button>
            )}
          </div>
        </div>

        {/* Search Bar & Sliding Pill Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
              <IconSearch className="w-3.5 h-3.5" />
            </span>
            <input
              type="text"
              placeholder="Search quests by brand or keyword..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-white/[0.08] focus:outline-none focus:border-emerald-500/60 bg-[#0e121b] text-white placeholder-slate-500 transition"
            />
          </div>

          <SlidingTabs
            tabs={filterTabOptions}
            activeId={activeFilter}
            onChange={setActiveFilter}
          />
        </div>
      </div>

      {/* ========================================================
          3. BENTO CAMPAIGN OFFER GRID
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

      {/* Persistent Layer3 Slide-Over Quest Sheet */}
      <QuestDrawer
        campaign={activeQuest}
        isOpen={Boolean(activeQuest)}
        onClose={() => setActiveQuest(null)}
        onRewardClaimed={() => {
          refetch();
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
