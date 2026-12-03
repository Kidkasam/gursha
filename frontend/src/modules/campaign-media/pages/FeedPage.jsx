import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import CampaignFeedList from '../components/CampaignFeedList';
import QuestDrawer from '../components/QuestDrawer';
import { useCampaignFeed } from '../hooks/useCampaignFeed';
import { useWallet } from '@/modules/ledger-wallet';
import { PhoneVerificationPanel, useAuth } from '@/modules/auth-identity';
import { useTranslation } from '@/shared/i18n';
import { formatETB } from '@/shared/utils';
import {
  Button,
  SpotlightCard,
  SlidingTabs,
  SpinningCounter,
  IconShieldCheck,
  IconClock,
  IconSearch,
  IconRefresh,
  IconCrown,
  IconZap,
} from '@/shared/ui';

export default function FeedPage() {
  const { user, refreshUser } = useAuth();
  const { campaigns, loading, refetch } = useCampaignFeed();
  const { balance, transactions } = useWallet();
  const { t } = useTranslation();

  const [activeQuest, setActiveQuest] = useState(null);
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'high' | 'short'
  const [searchQuery, setSearchQuery] = useState('');

  const txList = Array.isArray(transactions)
    ? transactions
    : Array.isArray(transactions?.data)
    ? transactions.data
    : [];

  const numBalance = Number(balance) || 0;
  const threshold = 100;
  const progressPct = Math.min(100, Math.round((numBalance / threshold) * 100));
  const remainingToGate = Math.max(0, threshold - numBalance);
  const isCashoutEligible = numBalance >= threshold;
  const verifiedCredits = txList.filter(
    (tx) =>
      tx.type?.includes('CREDIT') ||
      tx.type?.includes('credit') ||
      (!tx.type?.includes('DEBIT') && !tx.type?.includes('WITHDRAWAL') && Number(tx.amount) > 0)
  ).length;

  const handleWatchCampaign = (campaign) => {
    setActiveQuest(campaign);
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

  const filterTabOptions = [
    { id: 'all', label: t('feed.tabAll') },
    { id: 'high', label: t('feed.tabHigh') },
    { id: 'short', label: t('feed.tabShort') },
  ];

  const showRightBento = Boolean(featuredCampaign) || loading;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Unverified Phone Alert & Inline Verification */}
      {user && !user.phone_verified && (
        <PhoneVerificationPanel
          phone={user.phone}
          compact
          onVerified={() => refreshUser?.()}
        />
      )}

      {/* ========================================================
          1. BENTO HERO ROW (Live Vault Progress + Featured Top Quest)
          ======================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left: Live Verified Vault & Cashout Readiness */}
        <SpotlightCard
          glowColor="amber"
          className={`${
            showRightBento ? 'xl:col-span-7' : 'xl:col-span-12'
          } p-5 sm:p-6 bg-[#111113] border border-white/[0.08] rounded-xl h-full`}
        >
          <div className="flex flex-col justify-between h-full gap-5">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5">
                <p className="inline-flex items-center gap-2 border-l-2 border-emerald-500/80 pl-2.5 text-[11px] font-mono uppercase tracking-[0.14em] text-emerald-400">
                  <IconShieldCheck className="w-3.5 h-3.5" />
                  <span>{t('feed.eyebrow')}</span>
                </p>
                <div className="flex items-baseline gap-3">
                  <h2 className="font-display text-3xl sm:text-4xl font-bold text-white font-mono tabular-nums tracking-tight">
                    <SpinningCounter value={numBalance} decimals={2} suffix={` ${t('common.etb')}`} />
                  </h2>
                </div>
                <p className="text-xs text-zinc-400 max-w-md">
                  {isCashoutEligible
                    ? t('feed.cashoutReadyMsg')
                    : t('feed.cashoutNeededMsg', { remaining: formatETB(remainingToGate) })}
                </p>
              </div>

              <Link to="/wallet" className="shrink-0">
                <Button
                  variant={isCashoutEligible ? 'primary' : 'secondary'}
                  size="sm"
                  className={`whitespace-nowrap font-bold text-xs px-4 py-2 rounded-lg ${
                    isCashoutEligible
                      ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                      : 'bg-[#09090b] text-zinc-200 border-white/[0.1] hover:text-white'
                  }`}
                >
                  <IconZap className="w-3.5 h-3.5" />
                  <span>{isCashoutEligible ? t('feed.withdrawNow') : t('feed.viewVault')}</span>
                </Button>
              </Link>
            </div>

            {/* Real Progress Track + Live Ledger Stats */}
            <div className="space-y-3 pt-2 border-t border-white/[0.06]">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-zinc-400">
                    {t('feed.gateProgress', { pct: progressPct })}
                  </span>
                  <span className="text-amber-300 font-semibold">
                    {formatETB(numBalance)} / {formatETB(threshold)}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#09090b] border border-white/[0.07] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-[#09090b] border border-white/[0.06]">
                  <span className="text-[10px] font-mono text-zinc-500 block">
                    {t('feed.questsCredited')}
                  </span>
                  <span className="font-mono font-bold text-white mt-0.5 block">
                    {t('feed.verifiedCount', { count: verifiedCredits })}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#09090b] border border-white/[0.06]">
                  <span className="text-[10px] font-mono text-zinc-500 block">
                    {t('feed.neededToCashout')}
                  </span>
                  <span className="font-mono font-bold text-amber-300 mt-0.5 block">
                    {formatETB(remainingToGate)}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-[#09090b] border border-white/[0.06]">
                  <span className="text-[10px] font-mono text-zinc-500 block">
                    {t('feed.platformFee')}
                  </span>
                  <span className="font-mono font-bold text-emerald-400 mt-0.5 block">
                    {t('feed.zeroInstant')}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </SpotlightCard>

        {/* Right: Featured High-Paying Quest Spotlight */}
        {featuredCampaign ? (
          <SpotlightCard
            glowColor="emerald"
            className="xl:col-span-5 p-5 sm:p-6 bg-[#111113] border border-white/[0.08] rounded-xl h-full"
          >
            <div className="flex flex-col justify-between h-full gap-5">
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-lg bg-[#09090b] border border-white/[0.1] flex items-center justify-center shrink-0 text-emerald-400">
                  <IconCrown className="w-6 h-6" />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-mono text-slate-400">
                    <span className="uppercase tracking-[0.14em] text-amber-300/90">
                      {t('feed.featuredQuest')}
                    </span>
                    <span className="text-slate-600">/</span>
                    <span className="flex items-center gap-1">
                      <IconClock className="w-3.5 h-3.5 text-emerald-400" />
                      {t('feed.streamSeconds', { sec: featuredCampaign.duration_seconds || 30 })}
                    </span>
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-white tracking-tight truncate">
                    {featuredCampaign.title}
                  </h3>
                  <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                    {t('feed.featuredSub')}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-3.5 border-t border-white/[0.07]">
                <div className="shrink-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    {t('feed.questReward')}
                  </span>
                  <span className="text-2xl font-black text-amber-300 font-mono tabular-nums">
                    <SpinningCounter
                      value={Number(featuredCampaign.reward_per_view) || 0}
                      decimals={2}
                      prefix="+"
                      suffix={` ${t('common.etb')}`}
                    />
                  </span>
                </div>
                <Button
                  variant="primary"
                  size="md"
                  onClick={() => handleWatchCampaign(featuredCampaign)}
                  className="whitespace-nowrap shrink-0 font-bold text-xs px-5 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                >
                  {t('feed.startQuest')} →
                </Button>
              </div>
            </div>
          </SpotlightCard>
        ) : (
          loading && (
            <div className="xl:col-span-5 rounded-xl bg-[#111113] border border-white/[0.08] p-6 animate-pulse flex flex-col justify-between gap-4">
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
            <h2 className="font-display text-xl font-bold text-white tracking-tight flex items-baseline gap-2.5">
              <span>{t('feed.offerwallTitle')}</span>
              <span className="text-xs font-mono font-normal text-slate-400">
                / {t('feed.liveCount', { count: campaigns.length })}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-1.5">
              <span>{t('feed.availablePool')}</span>
              <strong className="text-emerald-400 font-mono tabular-nums">
                <SpinningCounter value={totalPool} decimals={2} suffix={` ${t('common.etb')}`} />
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
              className="bg-[#111113] border-white/[0.08] text-zinc-300 hover:text-white rounded-lg"
            >
              <IconRefresh className="w-3.5 h-3.5" />
              <span>{t('common.refresh')}</span>
            </Button>
          </div>
        </div>

        {/* Search Bar & Sliding Pill Tabs */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-zinc-500 pointer-events-none">
              <IconSearch className="w-3.5 h-3.5" />
            </span>
            <input
              type="text"
              placeholder={t('feed.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-lg border border-white/[0.08] focus:outline-none focus:border-emerald-500/60 bg-[#111113] text-white placeholder-zinc-500 transition"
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
    </div>
  );
}
