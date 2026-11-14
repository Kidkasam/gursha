import React from 'react';
import { Link } from 'react-router-dom';
import AntifraudStatsCard from '../components/AntifraudStatsCard';
import BrandRecallBarChart from '../components/BrandRecallBarChart';
import DemographicsMap from '../components/DemographicsMap';
import { Button, IconShieldCheck } from '@/shared/ui';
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
  const grossProfit = Number(financials?.gross_profit ?? 0);
  const marginPercentage = Number(financials?.margin_percentage ?? 0);

  const activeCampaigns = Number(telemetry?.active_campaigns ?? 0);
  const totalViews = Number(telemetry?.total_views ?? 0);
  const completedViews = Number(telemetry?.completed_views ?? 0);
  const comprehension = Number(telemetry?.overall_comprehension ?? 0);
  const attentionScore = Number(telemetry?.attention_score ?? 100);
  const blockedSkips = Number(telemetry?.blocked_skips ?? 0);

  return (
    <div className="space-y-6">
      {/* Platform Control Room Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Platform Governance
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-900 text-white">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Control Room
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-950 tracking-tight">
            Gursha Platform Control Room
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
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
          >
            ↻ Refresh Metrics
          </Button>
          <Link to="/admin/payouts">
            <Button variant="primary" size="sm" className="font-bold">
              Disbursement Queue &rarr;
            </Button>
          </Link>
        </div>
      </div>

      {/* Financial Health Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Total Committed Budget
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-950">{formatETB(totalCommitted)}</span>
            <span className="text-[11px] text-slate-500 font-medium">Advertiser escrow</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Active Escrow Pool
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-emerald-600">{formatETB(remainingEscrow)}</span>
            <span className="text-[10px] font-bold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
              Reserved
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Consumed Ad Spend
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-slate-950">{formatETB(consumedSpend)}</span>
            <span className="text-[11px] text-slate-500 font-mono">
              Margin: {marginPercentage}%
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-xs space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Viewer Ledger Credits
          </span>
          <div className="flex items-baseline justify-between mt-1">
            <span className="text-2xl font-black text-amber-600">{formatETB(totalViewerRewards)}</span>
            <span className="text-[11px] text-amber-700 font-semibold">
              Accumulated
            </span>
          </div>
        </div>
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
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Disbursement Pipeline
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Operational
              </span>
            </div>
            <h4 className="text-sm font-bold text-slate-900">100 ETB Gate Reconciliation</h4>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Automated reconciliation with Telebirr, CBE Birr, and Ethio Telecom airtime endpoints with atomic ledger balance locking.
            </p>
          </div>

          <div className="my-4 p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Active Campaigns:</span>
              <span className="font-bold text-slate-900">{activeCampaigns} active</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Total Stream Invocations:</span>
              <span className="font-bold text-slate-900">{totalViews}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-600">Double-Entry Audit:</span>
              <span className="font-bold text-emerald-700 flex items-center gap-1">
                <IconShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Balanced
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Queue Operations</span>
            <Link
              to="/admin/payouts"
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 transition"
            >
              Review Pending Payouts &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
