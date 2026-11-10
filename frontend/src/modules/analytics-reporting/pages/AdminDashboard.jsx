import React from 'react';
import { Link } from 'react-router-dom';
import AntifraudStatsCard from '../components/AntifraudStatsCard';
import { Button } from '@/shared/ui';
import { useAdminOverview } from '../hooks/useAnalytics';
import { formatETB } from '@/shared/utils';

export default function AdminDashboard() {
  const { overview, loading } = useAdminOverview();

  const financials = overview?.financials;
  const telemetry = overview?.telemetry;

  const blockedSkips = Number(telemetry?.blocked_skips ?? 0);
  const attentionScore = Number(telemetry?.attention_score ?? 100);
  const consumedSpend = Number(financials?.consumed_ad_spend ?? 0);
  const grossMargin = Number(financials?.margin_percentage ?? 0);
  const totalViewerRewards = Number(financials?.total_viewer_rewards ?? 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Platform Control Room</h1>
          <p className="text-sm text-gray-500">Real-time fraud telemetry, campaign metrics, and disbursement operations.</p>
        </div>
        <Link to="/admin/payouts">
          <Button variant="primary" size="sm">
            Disbursement Queue →
          </Button>
        </Link>
      </div>

      {loading && !overview ? (
        <div className="p-12 text-center text-gray-400 font-medium">Loading platform financials...</div>
      ) : (
        <>
          {/* Financial Health Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl border border-gray-200 bg-white shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Gross Platform Revenue</span>
              <p className="text-2xl font-black text-gray-900 mt-2">{formatETB(consumedSpend)}</p>
              <p className="text-xs text-gray-400 mt-1">Consumed CPV Advertiser Spend</p>
            </div>

            <div className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Platform Margin</span>
              <p className="text-2xl font-black text-emerald-900 mt-2">{grossMargin}%</p>
              <p className="text-xs text-emerald-700 mt-1">Gross Spread Over Viewer Payouts</p>
            </div>

            <div className="p-5 rounded-2xl border border-amber-200 bg-amber-50/50 shadow-sm">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Total Viewer Rewards</span>
              <p className="text-2xl font-black text-amber-950 mt-2">{formatETB(totalViewerRewards)}</p>
              <p className="text-xs text-amber-700 mt-1">Credited to Double-Entry Ledgers</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <AntifraudStatsCard blockedSkips={blockedSkips} attentionScore={attentionScore} />

            <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Disbursement Gateway</span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Active</span>
                </div>
                <h3 className="text-lg font-bold text-gray-900">100 ETB Cashout Pipeline</h3>
                <p className="text-xs text-gray-500 mt-1">
                  Supports Telebirr instant API, CBE Birr direct transfers, and bulk Airtime top-ups with full double-entry ledger refunds on rejection.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t flex items-center justify-between">
                <span className="text-xs text-gray-500">Scheduled reconciliation runner active</span>
                <Link to="/admin/payouts" className="text-xs font-bold text-emerald-600 hover:text-emerald-700">
                  Manage Queue &rarr;
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
