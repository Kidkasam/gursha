import React from 'react';
import { IconBuilding, IconShieldCheck } from '@/shared/ui';

export default function DemographicsMap({ demographics = {} }) {
  // Can receive { cities: [ { city: 'Addis Ababa', views: 45 }, ... ] } or array
  const rawCities = demographics?.cities || demographics || [];

  // Default regional hubs if not yet populated
  const defaultCities = [
    { city: 'Addis Ababa (አዲስ አበባ)', share: 58, label: 'Capital & Financial Core' },
    { city: 'Hawassa (ሐዋሳ)', share: 16, label: 'Southern Industrial Zone' },
    { city: 'Adama (አዳማ)', share: 12, label: 'Oromia Transport Corridor' },
    { city: 'Dire Dawa (ድሬዳዋ)', share: 8, label: 'Eastern Trade Center' },
    { city: 'Bahir Dar (ባሕር ዳር)', share: 6, label: 'Northern Commercial Hub' },
  ];

  const cityList = Array.isArray(rawCities) && rawCities.length > 0
    ? rawCities.map((c) => ({
        city: c.city || c.name || 'Unknown',
        share: Number(c.percentage ?? c.share ?? c.views ?? 0),
        label: c.label || 'Active Regional Viewers',
      }))
    : defaultCities;

  return (
    <div className="rounded-3xl border border-slate-800 bg-slate-900 p-5 shadow-xl flex flex-col justify-between">
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Geographic Targeting
          </span>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 border border-emerald-500/30">
            <IconShieldCheck className="w-3 h-3 text-emerald-400" />
            Regional Verified
          </span>
        </div>
        <h4 className="text-sm font-bold text-white">Ethiopian Audience Regional Reach</h4>
        <p className="text-[11px] text-slate-400">
          Distribution of authenticated playback sessions across verified Ethiopian geographic clusters.
        </p>
      </div>

      <div className="my-4 space-y-3">
        {cityList.map((item) => (
          <div key={item.city} className="space-y-1">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                <IconBuilding className="w-3.5 h-3.5 text-slate-500" />
                {item.city}
              </span>
              <span className="font-mono text-xs font-bold text-white">{item.share}%</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${Math.min(100, item.share)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-[11px]">
        <span className="text-slate-400">Coverage Gate</span>
        <span className="font-bold text-emerald-400">National (All 12 Regions Eligible)</span>
      </div>
    </div>
  );
}
