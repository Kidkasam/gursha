import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useManagedCampaigns } from '@/modules/campaign-media';
import { formatETB, formatDate } from '@/shared/utils';
import { useToast } from '@/shared/hooks';
import {
  Button,
  KpiSparklineCard,
  SlidingTabs,
  StatusPill,
  IconBuilding,
  IconCheck,
  IconShieldCheck,
  IconRefresh,
  IconSearch,
} from '@/shared/ui';

export default function AdminCampaignsPage() {
  const { campaigns, loading, updatingId, refetch, toggleStatus } = useManagedCampaigns();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => {
    const active = campaigns.filter((c) => c.status === 'active').length;
    const paused = campaigns.filter((c) => c.status === 'paused').length;
    const draft = campaigns.filter((c) => c.status === 'draft').length;
    const depleted = campaigns.filter(
      (c) => c.status === 'depleted' || Number(c.remaining_budget || 0) <= 0
    ).length;
    return { active, paused, draft, depleted };
  }, [campaigns]);

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (statusFilter !== 'all' && String(c.status).toLowerCase() !== statusFilter) {
        return false;
      }
      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        String(c.id).includes(q) ||
        String(c.title || '')
          .toLowerCase()
          .includes(q) ||
        String(c.advertiser_name || '')
          .toLowerCase()
          .includes(q)
      );
    });
  }, [campaigns, statusFilter, searchQuery]);

  const handleToggle = async (camp) => {
    const nextStatus = camp.status === 'active' ? 'paused' : 'active';
    try {
      await toggleStatus(camp.id, nextStatus);
      showToast(
        `Campaign #${camp.id} is now ${nextStatus}.`,
        nextStatus === 'active' ? 'success' : 'info'
      );
    } catch (err) {
      showToast(
        err?.response?.data?.message || `Unable to update campaign #${camp.id}.`,
        'error'
      );
    }
  };

  const tabs = [
    { id: 'all', label: `All (${campaigns.length})` },
    { id: 'active', label: `Active (${counts.active})` },
    { id: 'paused', label: `Paused (${counts.paused})` },
    { id: 'draft', label: `Draft (${counts.draft})` },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-zinc-400 mb-1">
            Platform Governance · Campaign Moderation
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            All Brand Campaigns &amp; Moderation
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Inspect active, draft, paused, and depleted advertiser quests across Gursha and enforce escrow or quality pauses.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={refetch}
          loading={loading}
          disabled={loading}
          className="bg-[#111113] border-white/[0.08] text-zinc-200 hover:text-white rounded-lg"
        >
          <IconRefresh className="w-3.5 h-3.5" />
          <span>Refresh Campaigns</span>
        </Button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiSparklineCard
          label="Total Platform Quests"
          value={String(campaigns.length)}
          deltaText={`${counts.active} live`}
          subtext="across all advertisers"
          tone="emerald"
          icon={<IconBuilding className="w-4 h-4" />}
          series={[Math.max(1, campaigns.length - 3), Math.max(1, campaigns.length - 1), campaigns.length]}
        />
        <KpiSparklineCard
          label="Paused / Draft Review"
          value={String(counts.paused + counts.draft)}
          deltaText={`${counts.draft} draft`}
          subtext={`${counts.paused} paused`}
          tone="amber"
          icon={<IconShieldCheck className="w-4 h-4" />}
          series={[counts.draft, counts.paused, counts.paused + counts.draft]}
        />
        <KpiSparklineCard
          label="Total Verified Views"
          value={String(campaigns.reduce((s, c) => s + Number(c.views_count || 0), 0))}
          deltaText="All campaigns"
          subtext="tracked interactions"
          tone="cyan"
          icon={<IconCheck className="w-4 h-4" />}
          series={
            campaigns.length > 0
              ? campaigns.slice(0, 7).map((c) => Number(c.views_count || 0))
              : [0, 0]
          }
        />
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SlidingTabs tabs={tabs} activeId={statusFilter} onChange={setStatusFilter} />

        <div className="relative w-full sm:w-72">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
            <IconSearch className="w-3.5 h-3.5" />
          </span>
          <input
            type="text"
            placeholder="Search brand, ID, or campaign..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8 pr-3 py-2 text-xs rounded-lg bg-[#111113] border border-white/[0.08] focus:border-emerald-500/50 focus:outline-none text-white placeholder-zinc-500"
          />
        </div>
      </div>

      {/* Moderation Table */}
      <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.06] text-xs">
            <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
              <tr>
                <th className="px-4 py-3">Campaign &amp; Brand</th>
                <th className="px-4 py-3">Escrow Left / Budget</th>
                <th className="px-4 py-3">CPV</th>
                <th className="px-4 py-3">Views</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-12 text-center text-zinc-500">
                    No campaigns match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((camp) => {
                  const st = String(camp.status || 'draft').toLowerCase();
                  const rem = Number(camp.remaining_budget ?? 0);
                  const bud = Number(camp.budget ?? rem) || 1;
                  const pct = Math.min(100, Math.max(0, Math.round((rem / bud) * 100)));
                  const canToggle = st === 'active' || st === 'paused';

                  return (
                    <tr key={camp.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-white">{camp.title}</p>
                        <p className="text-[10px] font-mono text-zinc-500">
                          #{camp.id} · {camp.advertiser_name || `Advertiser #${camp.advertiser_id}`} ·{' '}
                          {formatDate(camp.created_at)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 min-w-[160px]">
                        <div className="space-y-1">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className="text-white font-semibold">{formatETB(rem)}</span>
                            <span className="text-zinc-500">{pct}%</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-amber-300 whitespace-nowrap">
                        {formatETB(camp.reward_per_view ?? 0)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-white">
                        {Number(camp.views_count || 0)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusPill
                          status={camp.status || 'draft'}
                          tone={
                            st === 'active'
                              ? 'emerald'
                              : st === 'paused'
                              ? 'amber'
                              : st === 'depleted'
                              ? 'rose'
                              : 'neutral'
                          }
                        />
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {canToggle ? (
                            <Button
                              variant={st === 'active' ? 'secondary' : 'primary'}
                              size="sm"
                              onClick={() => handleToggle(camp)}
                              loading={updatingId === camp.id}
                              disabled={updatingId !== null}
                              className={`text-xs rounded-lg ${
                                st === 'active'
                                  ? 'bg-[#09090b] border-white/[0.1] text-amber-300 hover:border-amber-500/40'
                                  : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold'
                              }`}
                            >
                              {st === 'active' ? 'Pause' : 'Activate'}
                            </Button>
                          ) : (
                            <span className="text-[11px] font-mono text-zinc-500 uppercase">
                              {st}
                            </span>
                          )}
                          <Link
                            to="/advertiser"
                            className="text-[11px] font-mono text-zinc-400 hover:text-white px-2 py-1 rounded bg-[#09090b] border border-white/[0.08]"
                          >
                            Analytics
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
