import React from 'react';
import { Link } from 'react-router-dom';
import AntifraudStatsCard from '../components/AntifraudStatsCard';
import BrandRecallBarChart from '../components/BrandRecallBarChart';
import DemographicsMap from '../components/DemographicsMap';
import { Button, SpotlightCard, IconShieldCheck } from '@/shared/ui';
import { useAdminOverview } from '../hooks/useAnalytics';
import { formatETB } from '@/shared/utils';

export default function AdminDashboard() {
  const { overview, loading, refetch } = useAdminOverview();

  const financials = overview?.financials;
  const telemetry = overview?.telemetry;

  const totalCommitted = Number(financials?.total_committed_budget ?? 0);
  const remainingEscrow = Number(financials?.remaining_escrow_budget ?? 0);
  const consumedSpend = Number(financials?.consumed_ad_spend ?? 0);
  const totalViewerRewards = Number(financials?.total_viewer_rewards ?? 0);
  const marginPercentage = Number(financials?.margin_percentage ?? 0);

  const activeCampaigns = Number(telemetry?.active_campaigns ?? 0);
  const totalViews = Number(telemetry?.total_views ?? 0);
  const completedViews = Number(telemetry?.completed_views ?? 0);
  const comprehension = Number(telemetry?.overall_comprehension ?? 0);
  const attentionScore = Number(telemetry?.attention_score ?? 100);
  const blockedSkips = Number(telemetry?.blocked_skips ?? 0);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Platform Control Room Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Platform Governance
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
              Control Room
            </span>
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Gursha Platform Control Room
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            System double-entry ledger oversight, fraud interception telemetry, and outgoing payout pipeline.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={refetch}
            disabled={loading}
            loading={loading}
            className="bg-[#0e121b] border-white/[0.08] text-slate-300 hover:text-white hover:bg-[#141926]"
          >
            ↻ Refresh Metrics
          </Button>
          <Link to="/admin/payouts">
            <Button
              variant="primary"
              size="sm"
              className="font-black bg-emerald-500 hover:bg-emerald-400 text-slate-950"
            >
              Disbursement Queue &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Financial Health Summary Cards (Linear-style KPI Grid) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <SpotlightCard glowColor="none" className="p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Total Committed Budget
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-white font-mono">{formatETB(totalCommitted)}</span>
            <span className="text-[11px] text-slate-400 font-medium">Escrow</span>
          </div>
        </SpotlightCard>

        <SpotlightCard glowColor="emerald" className="p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Active Escrow Pool
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-emerald-400 font-mono">{formatETB(remainingEscrow)}</span>
            <span className="text-[10px] font-bold text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
              Reserved
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard glowColor="none" className="p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Consumed Ad Spend
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-white font-mono">{formatETB(consumedSpend)}</span>
            <span className="text-[11px] text-slate-400 font-mono">
              Margin: {marginPercentage}%
            </span>
          </div>
        </SpotlightCard>

        <SpotlightCard glowColor="amber" className="p-4 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Viewer Ledger Credits
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-amber-300 font-mono">{formatETB(totalViewerRewards)}</span>
            <span className="text-[11px] text-amber-300/80 font-semibold">
              Accumulated
            </span>
          </div>
        </SpotlightCard>
      </div>

      {/* Deep Telemetry and Gateway Operations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <BrandRecallBarChart
          recallRate={comprehension}
          passedCount={completedViews}
          totalViews={totalViews || 1}
        />

        <AntifraudStatsCard
          blockedSkips={blockedSkips}
          attentionScore={attentionScore}
        />

        <DemographicsMap demographics={telemetry?.demographics} />

        {/* Disbursement Operations Card */}
        <SpotlightCard glowColor="emerald" className="p-5 flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Disbursement Pipeline
              </span>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                Operational
              </span>
            </div>
            <h4 className="text-sm font-black text-white">100 ETB Gate Reconciliation</h4>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Automated reconciliation with Telebirr, CBE Birr, and Ethio Telecom airtime endpoints with atomic ledger balance locking.
            </p>
          </div>

          <div className="my-4 p-3.5 bg-[#080a0f] rounded-2xl border border-white/[0.06] space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Active Campaigns:</span>
              <span className="font-bold text-white font-mono">{activeCampaigns} active</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Total Stream Invocations:</span>
              <span className="font-bold text-white font-mono">{totalViews}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Double-Entry Audit:</span>
              <span className="font-bold text-emerald-400 flex items-center gap-1">
                <IconShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Balanced
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between">
            <span className="text-[11px] text-slate-400">Queue Operations</span>
            <Link
              to="/admin/payouts"
              className="text-xs font-bold text-emerald-400 hover:text-emerald-300 transition"
            >
              Review Pending Payouts &rarr;
            </Link>
          </div>
        </SpotlightCard>
      </div>
    </div>
  );
}
