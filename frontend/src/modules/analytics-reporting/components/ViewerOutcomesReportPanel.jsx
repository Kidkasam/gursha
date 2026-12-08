import React, { useMemo, useState } from 'react';
import {
  Button,
  DonutSplitChart,
  ProportionalBarList,
  SlidingTabs,
  StatusPill,
  IconSearch,
  IconShieldCheck,
} from '@/shared/ui';
import { useTranslation } from '@/shared/i18n';
import { formatETB, formatDate } from '@/shared/utils';

/**
 * Displays who succeeded vs failed, watch duration retention curve, escrow ROI savings,
 * and a filterable/exportable Playback Sessions Audit Log.
 */
export default function ViewerOutcomesReportPanel({
  campaignTitle = 'campaign',
  outcomes = {},
  watchRetention = [],
  financialSummary = {},
  recentSessions = [],
  cityBreakdown = [],
  mode = 'full', // 'full' | 'analytics' | 'sessions'
  extraActions = null,
}) {
  const { t, lang } = useTranslation();
  const [sessionFilter, setSessionFilter] = useState('all'); // 'all' | 'verified_passed' | 'incomplete' | 'flagged_anti_cheat'
  const [searchQuery, setSearchQuery] = useState('');

  const outcomeMeta = useMemo(
    () => ({
      verified_passed: {
        label: lang === 'am' ? 'በስኬት አልፏል' : 'Verified Pass',
        tone: 'emerald',
      },
      quiz_failed: {
        label: lang === 'am' ? 'ጥያቄ ወድቋል' : 'Quiz Failed',
        tone: 'amber',
      },
      dropped_early: {
        label: lang === 'am' ? 'ቀድሞ ወጥቷል' : 'Dropped Early',
        tone: 'neutral',
      },
      flagged_anti_cheat: {
        label: lang === 'am' ? 'በፀረ-ማጭበርበር ታግዷል' : 'Flagged Blocked',
        tone: 'rose',
      },
    }),
    [lang]
  );

  const verifiedCount = Number(outcomes?.verified_passed || 0);
  const quizFailedCount = Number(outcomes?.quiz_failed || 0);
  const droppedCount = Number(outcomes?.dropped_early || 0);
  const flaggedCount = Number(outcomes?.flagged_anti_cheat || 0);
  const totalSessions = verifiedCount + quizFailedCount + droppedCount + flaggedCount;

  const outcomeSegments = useMemo(
    () => [
      {
        label: lang === 'am' ? 'በስኬት የተረጋገጠ (የተከፈለ)' : 'Successfully Verified (Paid)',
        value: verifiedCount,
        color: '#10b981',
        valueLabel: `${verifiedCount} (${totalSessions > 0 ? Math.round((verifiedCount / totalSessions) * 100) : 0}%)`,
      },
      {
        label: lang === 'am' ? 'ተጠናቅቆ ጥያቄ የወደቀ' : 'Completed · Failed 15s Quiz',
        value: quizFailedCount,
        color: '#f59e0b',
        valueLabel: `${quizFailedCount}`,
      },
      {
        label: lang === 'am' ? 'ቀድሞ የተቋረጠ' : 'Dropped Off Early',
        value: droppedCount,
        color: '#64748b',
        valueLabel: `${droppedCount}`,
      },
      {
        label: lang === 'am' ? 'በፀረ-ማጭበርበር የታገደ' : 'Blocked Anti-Cheat (Scrub/Blur)',
        value: flaggedCount,
        color: '#f43f5e',
        valueLabel: `${flaggedCount}`,
      },
    ],
    [verifiedCount, quizFailedCount, droppedCount, flaggedCount, totalSessions, lang]
  );

  const retentionItems = useMemo(
    () =>
      watchRetention.map((r) => ({
        label: lang === 'am' ? `${r.bucket} ርዝመት` : `${r.bucket} Duration`,
        share: Math.round(Number(r.share || 0)),
        countLabel:
          lang === 'am'
            ? `${r.count} ተመልካች`
            : `${r.count} viewer${r.count === 1 ? '' : 's'}`,
      })),
    [watchRetention, lang]
  );

  const filteredSessions = useMemo(() => {
    return recentSessions.filter((s) => {
      if (sessionFilter === 'verified_passed' && s.outcome !== 'verified_passed') return false;
      if (
        sessionFilter === 'incomplete' &&
        s.outcome !== 'quiz_failed' &&
        s.outcome !== 'dropped_early'
      ) {
        return false;
      }
      if (sessionFilter === 'flagged_anti_cheat' && s.outcome !== 'flagged_anti_cheat') return false;

      const q = searchQuery.trim().toLowerCase();
      if (!q) return true;
      return (
        String(s.viewer_label || '').toLowerCase().includes(q) ||
        String(s.city || '').toLowerCase().includes(q) ||
        String(s.gender || '').toLowerCase().includes(q) ||
        String(s.age_group || '').toLowerCase().includes(q) ||
        String(s.survey_answer || '').toLowerCase().includes(q)
      );
    });
  }, [recentSessions, sessionFilter, searchQuery]);

  const handleExportSessionsCsv = () => {
    const header = [
      'Session ID',
      'Viewer',
      'City',
      'Gender',
      'Age Group',
      'Watched Seconds',
      'Duration Seconds',
      'Watch %',
      'Outcome',
      'Flag Reason',
      'Survey Answer',
      'Timestamp',
    ];
    const escapeCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = filteredSessions.map((s) => [
      s.id,
      s.viewer_label,
      s.city,
      s.gender,
      s.age_group,
      s.watched_seconds,
      s.duration_seconds,
      `${s.watch_pct}%`,
      outcomeMeta[s.outcome]?.label || s.outcome,
      s.flag_reason || '',
      s.survey_answer || '',
      s.created_at || '',
    ]);
    const csv = [header, ...rows].map((r) => r.map(escapeCell).join(',')).join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const slug = campaignTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    link.setAttribute('download', `gursha_watch_report_${slug}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const settledSpend = Number(financialSummary?.settled_spend ?? 0);
  const wastedAvoided = Number(financialSummary?.wasted_spend_avoided ?? 0);
  const estimatedRemainingViews = Number(financialSummary?.estimated_remaining_views ?? 0);
  const avgWatched = Number(financialSummary?.avg_watched_seconds ?? 0);
  const clipDuration = Number(financialSummary?.duration_seconds ?? 30);

  const showAnalyticsBlocks = mode === 'full' || mode === 'analytics';
  const showSessionAudit = mode === 'full' || mode === 'sessions';

  return (
    <div className="space-y-4">
      {showAnalyticsBlocks && (
        <>
          {/* Row A: Watch Outcomes Donut + Watch Depth Retention + Escrow Cost Savings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <DonutSplitChart
          title={t('advertiser.outcomesTitle')}
          subtitle={t('advertiser.outcomesSub')}
          centerValue={String(totalSessions)}
          centerLabel={lang === 'am' ? 'እይታዎች' : 'Sessions'}
          segments={outcomeSegments}
          emptyText={t('common.noData')}
        />

        <ProportionalBarList
          title={t('advertiser.retentionTitle')}
          subtitle={t('advertiser.retentionSub')}
          items={retentionItems}
          emptyText={t('common.noData')}
          footerLeft={lang === 'am' ? 'አማካይ የእይታ ጊዜ' : 'Avg. Watch Time'}
          footerRight={`${avgWatched}s / ${clipDuration}s`}
        />

        {/* Cost Efficiency & Wasted Spend Saved Card */}
        <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-4">
          <div>
            <h3 className="font-display text-base font-bold text-white tracking-tight">
              {t('advertiser.roiTitle')}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {t('advertiser.roiSub')}
            </p>
          </div>

          <div className="space-y-2.5 my-auto">
            <div className="p-3 rounded-lg bg-[#09090b] border border-white/[0.06] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-zinc-400 block">{t('advertiser.settledSpend')}</span>
                <span className="text-[10px] font-mono text-zinc-500">
                  {lang === 'am' ? `${verifiedCount} የተከፈለባቸው` : `${verifiedCount} paid completions`}
                </span>
              </div>
              <span className="font-mono font-bold text-white text-sm">
                {formatETB(settledSpend)}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-emerald-500/[0.08] border border-emerald-500/25 flex items-center justify-between">
              <div>
                <span className="text-[11px] font-semibold text-emerald-300 block">
                  {t('advertiser.wastedSpendAvoided')}
                </span>
                <span className="text-[10px] font-mono text-emerald-400/80">
                  {lang === 'am'
                    ? `${quizFailedCount + droppedCount + flaggedCount} የታገዱ / ያልተረጋገጡ`
                    : `${quizFailedCount + droppedCount + flaggedCount} blocked / unverified views`}
                </span>
              </div>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {formatETB(wastedAvoided)}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-[#09090b] border border-white/[0.06] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-zinc-400 block">{t('advertiser.remainingRunway')}</span>
                <span className="text-[10px] font-mono text-zinc-500">
                  {formatETB(financialSummary?.reward_per_view || 0)} {lang === 'am' ? 'በእይታ' : 'CPV'}
                </span>
              </div>
              <span className="font-mono font-bold text-amber-300 text-sm">
                {lang === 'am' ? `~${estimatedRemainingViews} እይታ` : `~${estimatedRemainingViews} views`}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-zinc-400">
            <span className="flex items-center gap-1.5">
              <IconShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              {lang === 'am' ? 'የክፍያ ደንብ' : 'Billing Rule'}
            </span>
            <span className="text-zinc-200">
              {lang === 'am' ? 'በተረጋገጠ ትውስታ ብቻ' : 'Verified Recall Only'}
            </span>
          </div>
        </div>
      </div>

      {/* Row B: City Performance Table (Success vs Fail per City) if multi-city data exists */}
      {cityBreakdown.length > 0 && (
        <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/[0.07] flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-white">
                {t('advertiser.cityTableTitle')}
              </h3>
              <p className="text-[11px] text-zinc-400">
                {t('advertiser.cityTableSub')}
              </p>
            </div>
            <span className="text-[11px] font-mono text-zinc-500">
              {lang === 'am'
                ? `${cityBreakdown.length} ከተሞች`
                : `${cityBreakdown.length} active hub${cityBreakdown.length === 1 ? '' : 's'}`}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-white/[0.06] text-xs">
              <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
                <tr>
                  <th className="px-4 py-2.5">{lang === 'am' ? 'ከተማ' : 'City Hub'}</th>
                  <th className="px-4 py-2.5 text-right">{lang === 'am' ? 'የታየ' : 'Watched'}</th>
                  <th className="px-4 py-2.5 text-right">{lang === 'am' ? '100% ሙሉ' : '100% Full'}</th>
                  <th className="px-4 py-2.5 text-right">{t('common.verified')}</th>
                  <th className="px-4 py-2.5 text-right">{lang === 'am' ? 'የወደቀ / የተቋረጠ' : 'Failed / Drop'}</th>
                  <th className="px-4 py-2.5 text-right">{lang === 'am' ? 'የስኬት መጠን' : 'Success Rate'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05] text-zinc-300">
                {cityBreakdown.map((c) => (
                  <tr key={c.city} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-2.5 font-medium text-white">
                      {t(`common.cities.${c.city}`, c.city)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono">{c.views}</td>
                    <td className="px-4 py-2.5 text-right font-mono">{c.completed}</td>
                    <td className="px-4 py-2.5 text-right font-mono font-semibold text-emerald-400">
                      {c.verified}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono text-rose-400/90">
                      {c.failed}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono font-bold text-white">
                      {c.pass_rate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
          )}
        </>
      )}

      {showSessionAudit && (
        <>
          {/* Row C: Searchable & Exportable Viewer Watch Sessions Audit Report */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden">
            <div className="px-5 py-4 border-b border-white/[0.07] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-bold text-white tracking-tight">
                    {t('advertiser.sessionReportTitle')}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {t('advertiser.sessionReportSub')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {extraActions}
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleExportSessionsCsv}
                    disabled={filteredSessions.length === 0}
                    className="bg-[#09090b] border-white/[0.08] text-zinc-200 hover:text-white rounded-lg text-xs"
                  >
                    {t('advertiser.exportSessionsCsv')}
                  </Button>
                </div>
              </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <SlidingTabs
              tabs={[
                { id: 'all', label: `${t('common.all')} (${recentSessions.length})` },
                { id: 'verified_passed', label: `${t('common.verified')} (${verifiedCount})` },
                {
                  id: 'incomplete',
                  label: `${lang === 'am' ? 'ያልተሟሉ' : 'Incomplete / Failed'} (${quizFailedCount + droppedCount})`,
                },
                { id: 'flagged_anti_cheat', label: `${lang === 'am' ? 'የታገዱ' : 'Flagged'} (${flaggedCount})` },
              ]}
              activeId={sessionFilter}
              onChange={setSessionFilter}
            />

            <div className="relative w-full md:w-72">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-zinc-500 pointer-events-none">
                <IconSearch className="w-3.5 h-3.5" />
              </span>
              <input
                type="text"
                placeholder={t('advertiser.searchSessionsPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-[#09090b] border border-white/[0.08] focus:border-emerald-500/50 focus:outline-none text-white placeholder-zinc-500"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/[0.06] text-xs">
            <thead className="bg-[#09090b] text-left text-[10px] font-mono text-zinc-400 uppercase tracking-[0.14em]">
              <tr>
                <th className="px-4 py-3">{lang === 'am' ? 'ተመልካች እና ከተማ' : 'Viewer & City'}</th>
                <th className="px-4 py-3">{lang === 'am' ? 'ዕድሜ / ፆታ' : 'Age / Gender'}</th>
                <th className="px-4 py-3">{lang === 'am' ? 'የእይታ ጥልቀት' : 'Watch Depth'}</th>
                <th className="px-4 py-3">{lang === 'am' ? 'ውጤት' : 'Outcome'}</th>
                <th className="px-4 py-3">{lang === 'am' ? 'አስተያየት' : 'Survey Intent'}</th>
                <th className="px-4 py-3 text-right">{t('wallet.colDate')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05] text-zinc-300">
              {filteredSessions.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-10 text-center text-zinc-500">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                filteredSessions.map((session) => {
                  const meta = outcomeMeta[session.outcome] || {
                    label: session.outcome,
                    tone: 'neutral',
                  };
                  return (
                    <tr key={session.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{session.viewer_label}</p>
                        <p className="text-[10px] font-mono text-zinc-500">
                          {t(`common.cities.${session.city}`, session.city)}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono text-[11px]">
                        <span className="text-zinc-200">{session.age_group}</span>
                        <span className="text-zinc-600 mx-1.5">·</span>
                        <span className="text-zinc-400">
                          {t(`common.genders.${session.gender}`, session.gender)}
                        </span>
                      </td>
                      <td className="px-4 py-3 min-w-[130px]">
                        <div className="space-y-1">
                          <div className="flex justify-between font-mono text-[11px]">
                            <span className="text-white">
                              {session.watched_seconds}s / {session.duration_seconds}s
                            </span>
                            <span className="text-zinc-500">{session.watch_pct}%</span>
                          </div>
                          <div className="w-full h-1 rounded-full bg-zinc-900 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                session.outcome === 'verified_passed'
                                  ? 'bg-emerald-500'
                                  : session.outcome === 'flagged_anti_cheat'
                                  ? 'bg-rose-500'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${Math.min(100, session.watch_pct)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <StatusPill status={meta.label} tone={meta.tone} />
                        {session.flag_reason && (
                          <div className="text-[10px] font-mono text-rose-400 mt-0.5">
                            {session.flag_reason}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {session.survey_answer ? (
                          <span className="font-medium text-white">{session.survey_answer}</span>
                        ) : (
                          <span className="font-mono text-zinc-600">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-[11px] text-zinc-500 whitespace-nowrap">
                        {session.created_at ? formatDate(session.created_at) : '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
