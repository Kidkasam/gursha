import React from 'react';
import { DonutSplitChart, IconUser } from '@/shared/ui';
import { useTranslation } from '@/shared/i18n';

/**
 * Displays Age Group & Gender watch volume + verified pass vs fail comparison.
 */
export default function AudienceDemographicsPanel({ ageGroups = [], genders = [] }) {
  const { t, lang } = useTranslation();
  const totalAgeViews = ageGroups.reduce((s, r) => s + Number(r.views || 0), 0);

  const genderColors = {
    Female: '#10b981',
    Male: '#e4e4e7',
    Unspecified: '#52525b',
  };

  const genderSegments = genders.map((g) => ({
    label: t(`common.genders.${g.gender}`, g.gender),
    value: Number(g.views || 0),
    color: genderColors[g.gender] || '#94a3b8',
    valueLabel:
      lang === 'am'
        ? `${g.views} (${g.share}%) · ${g.pass_rate}% ስኬት`
        : `${g.views} (${g.share}%) · ${g.pass_rate}% pass`,
  }));

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Left: Age Group Watched vs Verified Success Breakdown */}
      <div className="xl:col-span-7 rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-white tracking-tight">
              {t('advertiser.ageGroupTitle')}
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              {t('advertiser.ageGroupSub')}
            </p>
          </div>
          <span className="text-[11px] font-mono text-zinc-400">
            {lang === 'am'
              ? `${totalAgeViews} እይታ`
              : `${totalAgeViews} session${totalAgeViews === 1 ? '' : 's'}`}
          </span>
        </div>

        {ageGroups.length === 0 ? (
          <div className="py-10 text-center text-xs text-zinc-500 font-mono my-auto">
            {t('common.noData')}
          </div>
        ) : (
          <div className="space-y-4 my-auto">
            {ageGroups.map((row) => {
              const views = Number(row.views || 0);
              const verified = Number(row.verified || 0);
              const failed = Number(row.failed || 0);
              const passPct = views > 0 ? Math.round((verified / views) * 100) : 0;
              const failPct = views > 0 ? Math.max(0, 100 - passPct) : 0;

              return (
                <div key={row.bracket} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white px-2 py-0.5 rounded bg-[#09090b] border border-white/[0.08]">
                        {lang === 'am' ? `${row.bracket} ዓመት` : `${row.bracket} yrs`}
                      </span>
                      <span className="text-zinc-400 font-mono text-[11px]">
                        {lang === 'am' ? `${views} የታየ (${row.share}%)` : `${views} watched (${row.share}%)`}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 font-mono text-[11px]">
                      <span className="text-emerald-400 font-semibold">
                        {t('feed.verifiedCount', { count: verified })}
                      </span>
                      <span className="text-rose-400/90">
                        {lang === 'am' ? `${failed} ያልተሟላ` : `${failed} incomplete`}
                      </span>
                      <span className="text-white font-bold w-12 text-right">
                        {row.pass_rate}%
                      </span>
                    </div>
                  </div>

                  {/* Proportional Verified vs Incomplete Bar */}
                  <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden flex">
                    {passPct > 0 && (
                      <div
                        className="h-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${passPct}%` }}
                        title={t('feed.verifiedCount', { count: verified })}
                      />
                    )}
                    {failPct > 0 && (
                      <div
                        className="h-full bg-rose-500/45 transition-all duration-500"
                        style={{ width: `${failPct}%` }}
                        title={`${failed}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}

            <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-zinc-500">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-zinc-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {lang === 'am' ? 'የተረጋገጠ ትውስታ' : 'Verified Recall Pass'}
                </span>
                <span className="inline-flex items-center gap-1.5 text-zinc-400">
                  <span className="w-2 h-2 rounded-full bg-rose-500/60" />
                  {lang === 'am' ? 'ያልተሟላ / የወደቀ' : 'Failed Quiz / Incomplete'}
                </span>
              </div>
              <span>{lang === 'am' ? 'ከተመልካች ዕድሜ የተሰላ' : 'Computed from viewer birth_date'}</span>
            </div>
          </div>
        )}
      </div>

      {/* Right: Gender Distribution & Pass Rate */}
      <div className="xl:col-span-5 flex flex-col gap-4">
        <DonutSplitChart
          className="flex-1"
          title={t('advertiser.genderTitle')}
          subtitle={t('advertiser.genderSub')}
          centerValue={String(totalAgeViews)}
          centerLabel={lang === 'am' ? 'ተመልካቾች' : 'Viewers'}
          segments={genderSegments}
          emptyText={t('common.noData')}
        />

        {genders.length > 0 && (
          <div className="rounded-xl border border-white/[0.08] bg-[#111113] p-4 grid grid-cols-2 gap-3">
            {genders.slice(0, 2).map((g) => (
              <div
                key={g.gender}
                className="p-3 rounded-lg bg-[#09090b] border border-white/[0.06] space-y-1"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <IconUser className="w-3.5 h-3.5 text-zinc-400" />
                    {t(`common.genders.${g.gender}`, g.gender)}
                  </span>
                  <span className="font-mono font-bold text-emerald-400">{g.pass_rate}%</span>
                </div>
                <p className="text-[11px] font-mono text-zinc-400">
                  <span className="text-emerald-400">
                    {lang === 'am' ? `${g.verified} ያለፈ` : `${g.verified} passed`}
                  </span>{' '}
                  ·{' '}
                  <span className="text-zinc-500">
                    {lang === 'am' ? `${g.failed} የወደቀ` : `${g.failed} failed`}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
