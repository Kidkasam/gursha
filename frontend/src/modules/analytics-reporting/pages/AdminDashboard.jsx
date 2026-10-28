import React from 'react';
import { Link } from 'react-router-dom';
import AntifraudStatsCard from '../components/AntifraudStatsCard';
import { Button } from '@/shared/ui';

export default function AdminDashboard() {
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AntifraudStatsCard blockedSkips={580} attentionScore={97} />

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
            <span className="text-xs text-gray-500">Batch disbursement runner ready</span>
            <Link to="/admin/payouts" className="text-xs font-bold text-emerald-600 hover:text-emerald-700">
              Manage Queue &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
