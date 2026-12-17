import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from '@/shared/i18n';
import { formatChartLabel } from '@/shared/utils';

const TONE_MAP = {
  emerald: {
    stroke: '#10b981',
    fillId: 'grad-emerald',
    iconBg: 'bg-[#09090b] text-emerald-400 border-emerald-500/25',
    delta: 'text-emerald-400',
    dot: 'bg-emerald-400',
  },
  cyan: {
    stroke: '#d4d4d8',
    fillId: 'grad-silver',
    iconBg: 'bg-[#09090b] text-zinc-300 border-white/[0.08]',
    delta: 'text-zinc-300',
    dot: 'bg-zinc-300',
  },
  blue: {
    stroke: '#a1a1aa',
    fillId: 'grad-zinc',
    iconBg: 'bg-[#09090b] text-zinc-300 border-white/[0.08]',
    delta: 'text-zinc-300',
    dot: 'bg-zinc-400',
  },
  amber: {
    stroke: '#71717a',
    fillId: 'grad-muted',
    iconBg: 'bg-[#09090b] text-zinc-300 border-white/[0.08]',
    delta: 'text-zinc-300',
    dot: 'bg-zinc-500',
  },
  rose: {
    stroke: '#f43f5e',
    fillId: 'grad-rose',
    iconBg: 'bg-[#09090b] text-rose-400 border-rose-500/25',
    delta: 'text-rose-400',
    dot: 'bg-rose-400',
  },
};

function buildSmoothPath(points, width, height, paddingY = 8) {
  if (!points || points.length === 0) return { line: '', area: '', coords: [] };
  const minVal = Math.min(...points);
  const maxVal = Math.max(...points);
  const span = maxVal - minVal || 1;
  const usableH = Math.max(8, height - paddingY * 2);

  const coords = points.map((val, i) => {
    const x = points.length === 1 ? width / 2 : (i / (points.length - 1)) * width;
    const y = paddingY + usableH - ((val - minVal) / span) * usableH;
    return { x, y, value: val };
  });

  if (coords.length === 1) {
    const pt = coords[0];
    return {
      line: `M 0 ${pt.y} L ${width} ${pt.y}`,
      area: `M 0 ${height} L 0 ${pt.y} L ${width} ${pt.y} L ${width} ${height} Z`,
      coords,
    };
  }

  let line = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 1; i < coords.length; i += 1) {
    const prev = coords[i - 1];
    const curr = coords[i];
    const midX = ((prev.x + curr.x) / 2).toFixed(2);
    line += ` C ${midX} ${prev.y.toFixed(2)}, ${midX} ${curr.y.toFixed(2)}, ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`;
  }

  const last = coords[coords.length - 1];
  const first = coords[0];
  const area = `${line} L ${last.x.toFixed(2)} ${height} L ${first.x.toFixed(2)} ${height} Z`;

  return { line, area, coords };
}

/**
 * KPI summary card with bottom-anchored animated sparkline wave and icon tile.
 */
export function KpiSparklineCard({
  label,
  value,
  subtext,
  deltaText,
  deltaPositive = true,
  tone = 'emerald',
  icon,
  series = [32, 38, 35, 48, 44, 58, 63, 72],
  action,
  className = '',
}) {
  const style = TONE_MAP[tone] || TONE_MAP.emerald;
  const gradId = `${style.fillId}-${React.useId().replace(/:/g, '')}`;
  const { line, area } = useMemo(() => buildSmoothPath(series, 260, 44, 6), [series]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className={`relative rounded-xl border border-white/[0.08] bg-[#111113] overflow-hidden flex flex-col justify-between transition-colors hover:border-white/[0.14] ${className}`}
    >
      <div className="p-4 sm:p-5 pb-2">
        <div className="flex items-center justify-between gap-2.5">
          <span className="text-xs font-medium text-zinc-400 truncate">{label}</span>
          {icon && (
            <div
              className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${style.iconBg}`}
            >
              {icon}
            </div>
          )}
        </div>

        <div className="mt-1.5 font-display text-lg sm:text-xl font-bold text-white tracking-tight font-mono tabular-nums truncate">
          {value}
        </div>

        <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0 truncate">
            {deltaText && (
              <span
                className={`font-mono font-semibold ${
                  deltaPositive ? style.delta : 'text-rose-400'
                }`}
              >
                {deltaText}
              </span>
            )}
            {subtext && <span className="text-zinc-500 truncate">{subtext}</span>}
          </div>
          {action}
        </div>
      </div>

      {/* Bottom Edge Sparkline Wave */}
      <svg
        viewBox="0 0 260 44"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="w-full h-11 block mt-1"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={style.stroke} stopOpacity="0.28" />
            <stop offset="100%" stopColor={style.stroke} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradId})`} />
        <motion.path
          d={line}
          fill="none"
          stroke={style.stroke}
          strokeWidth="1.75"
          strokeLinecap="round"
          initial={{ pathLength: 0.1, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
    </motion.div>
  );
}

/**
 * Interactive SVG Area Trend Chart with metric switcher pills and crosshair hover tooltip.
 */
export function SmoothAreaTrendChart({
  title,
  subtitle,
  seriesList = [], // [{ id, label, unitPrefix, unitSuffix, tone, points: [{ label, value }] }]
  defaultMetricId,
  className = '',
}) {
  const { lang } = useTranslation();
  const [activeId, setActiveId] = useState(defaultMetricId || seriesList[0]?.id);
  const [hoverIndex, setHoverIndex] = useState(null);
  const svgRef = useRef(null);

  const activeSeries =
    seriesList.find((s) => s.id === activeId) || seriesList[0] || { points: [], tone: 'emerald' };
  const style = TONE_MAP[activeSeries.tone] || TONE_MAP.emerald;
  const gradId = `area-${React.useId().replace(/:/g, '')}`;

  const W = 680;
  const H = 220;
  const values = activeSeries.points.map((p) => Number(p.value) || 0);
  const minVal = Math.min(...values, 0);
  const maxVal = Math.max(...values, 1);

  const { line, area, coords } = useMemo(
    () => buildSmoothPath(values, W, H, 18),
    [values]
  );

  const handleMouseMove = (e) => {
    const svg = svgRef.current;
    if (!svg || coords.length === 0) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    let closestIdx = 0;
    let minDist = Infinity;
    coords.forEach((pt, idx) => {
      const dist = Math.abs(pt.x - relX);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = idx;
      }
    });
    setHoverIndex(closestIdx);
  };

  const activePt = hoverIndex !== null ? coords[hoverIndex] : null;
  const activePointMeta = hoverIndex !== null ? activeSeries.points[hoverIndex] : null;

  const formatTick = (v) => {
    if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
    return `${Math.round(v)}`;
  };

  const yTicks = [maxVal, maxVal * 0.66, maxVal * 0.33, minVal];

  return (
    <div
      className={`rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-4 ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-base font-bold text-white tracking-tight">{title}</h3>
          {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
        </div>

        {seriesList.length > 1 && (
          <div className="inline-flex items-center p-0.5 rounded-lg bg-[#09090b] border border-white/[0.08] self-start sm:self-auto">
            {seriesList.map((item) => {
              const selected = item.id === activeSeries.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveId(item.id);
                    setHoverIndex(null);
                  }}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    selected
                      ? 'bg-[#1a1a1f] text-white border border-white/[0.1]'
                      : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="relative flex gap-3 items-stretch">
        {/* Y-Axis Labels */}
        <div className="hidden sm:flex flex-col justify-between py-2 text-[10px] font-mono text-zinc-500 text-right w-10 shrink-0">
          {yTicks.map((val, idx) => (
            <span key={idx}>
              {activeSeries.unitPrefix || ''}
              {formatTick(val)}
            </span>
          ))}
        </div>

        {/* Plot Canvas */}
        <div className="relative flex-1 min-w-0">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            onMouseMove={handleMouseMove}
            onMouseLeave={() => setHoverIndex(null)}
            className="w-full h-52 cursor-crosshair overflow-visible"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={style.stroke} stopOpacity="0.32" />
                <stop offset="100%" stopColor={style.stroke} stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {/* Horizontal subtle grid lines */}
            {[0.15, 0.42, 0.69, 0.94].map((ratio, idx) => (
              <line
                key={idx}
                x1="0"
                y1={H * ratio}
                x2={W}
                y2={H * ratio}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="4 4"
              />
            ))}

            <path d={area} fill={`url(#${gradId})`} />
            <motion.path
              key={activeSeries.id}
              d={line}
              fill="none"
              stroke={style.stroke}
              strokeWidth="2.2"
              strokeLinecap="round"
              initial={{ pathLength: 0.15, opacity: 0.5 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            />

            {/* Active Cursor Vertical Line + Node */}
            {activePt && (
              <>
                <line
                  x1={activePt.x}
                  y1={8}
                  x2={activePt.x}
                  y2={H}
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="1"
                />
                <circle
                  cx={activePt.x}
                  cy={activePt.y}
                  r="5"
                  fill="#09090b"
                  stroke={style.stroke}
                  strokeWidth="2.5"
                />
              </>
            )}
          </svg>

          {/* Floating Tooltip Readout */}
          {activePt && activePointMeta && (
            <div
              className="pointer-events-none absolute top-2 z-20 px-3 py-2 rounded-lg bg-[#09090b]/95 border border-white/[0.14] shadow-2xl text-xs whitespace-nowrap"
              style={{
                left: `min(calc(100% - 140px), max(8px, ${(activePt.x / W) * 100}%))`,
              }}
            >
              <span className="text-[10px] font-mono text-zinc-400 block">
                {formatChartLabel(activePointMeta, lang)}
              </span>
              <span className="font-mono font-bold text-white">
                {activeSeries.unitPrefix || ''}
                {Number(activePointMeta.value).toLocaleString()}
                {activeSeries.unitSuffix || ''}
              </span>
            </div>
          )}

          {/* X-Axis Labels */}
          <div className="flex justify-between items-center pt-2 text-[10px] font-mono text-zinc-500">
            {activeSeries.points.map((pt, idx) => (
              <span
                key={idx}
                className={idx % 2 === 1 && activeSeries.points.length > 7 ? 'hidden sm:inline' : ''}
              >
                {formatChartLabel(pt, lang)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Clean Donut Ring Chart with center metric & tabular legend.
 */
export function DonutSplitChart({
  title,
  subtitle,
  centerValue,
  centerLabel,
  segments = [], // [{ label, value, color, valueLabel }]
  emptyText = 'No distribution records recorded yet.',
  className = '',
}) {
  const total = segments.reduce((sum, s) => sum + (Number(s.value) || 0), 0);
  const radius = 50;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;

  return (
    <div
      className={`rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-4 ${className}`}
    >
      <div>
        <h3 className="font-display text-base font-bold text-white tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
      </div>

      {total <= 0 ? (
        <div className="py-10 text-center text-xs text-zinc-500 font-mono">{emptyText}</div>
      ) : (
        <div className="flex flex-col sm:flex-row xl:flex-col 2xl:flex-row items-center gap-5 my-auto">
          <div className="relative w-40 h-40 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 124 124" className="w-full h-full -rotate-90">
              <circle
                cx="62"
                cy="62"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="10"
              />
              {segments.map((seg) => {
                const val = Number(seg.value) || 0;
                if (val <= 0) return null;
                const pct = val / total;
                const segLength = Math.max(0, pct * circumference - 3);
                const dashOffset = -(cumulativePct * circumference);
                cumulativePct += pct;
                return (
                  <circle
                    key={seg.label}
                    cx="62"
                    cy="62"
                    r={radius}
                    fill="none"
                    stroke={seg.color || '#10b981'}
                    strokeWidth="10"
                    strokeDasharray={`${segLength} ${circumference}`}
                    strokeDashoffset={dashOffset}
                    strokeLinecap="round"
                  />
                );
              })}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-6">
              <span
                className={`font-display font-bold text-white font-mono leading-tight tracking-tight ${
                  String(centerValue || '').length >= 8 ? 'text-xs' : 'text-lg'
                }`}
              >
                {centerValue}
              </span>
              {centerLabel && (
                <span className="text-[10px] font-mono text-zinc-400 mt-0.5">{centerLabel}</span>
              )}
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            {segments.map((seg) => {
              const val = Number(seg.value) || 0;
              const pct = total > 0 ? Math.round((val / total) * 100) : 0;
              return (
                <div key={seg.label} className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 text-zinc-300 truncate">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color || '#10b981' }}
                    />
                    <span className="truncate">{seg.label}</span>
                  </span>
                  <span className="font-mono font-semibold text-white shrink-0">
                    {seg.valueLabel || `${pct}%`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Multi-ring radial arc indicator (inspired by Concentric Device Usage ring chart).
 */
export function ConcentricRadialRings({
  title,
  subtitle,
  rings = [], // [{ label, percentage, color }]
  footerLeft,
  footerRight,
  className = '',
}) {
  return (
    <div
      className={`rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-4 ${className}`}
    >
      <div>
        <h3 className="font-display text-base font-bold text-white tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex flex-col 2xl:flex-row items-center gap-5 my-auto">
        <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
            {rings.slice(0, 4).map((ring, idx) => {
              const r = 56 - idx * 12;
              const circ = 2 * Math.PI * r;
              const pct = Math.min(100, Math.max(4, Number(ring.percentage) || 0));
              const dash = (pct / 100) * circ;
              return (
                <g key={ring.label}>
                  <circle
                    cx="70"
                    cy="70"
                    r={r}
                    fill="none"
                    stroke="rgba(255,255,255,0.06)"
                    strokeWidth="7"
                  />
                  <motion.circle
                    cx="70"
                    cy="70"
                    r={r}
                    fill="none"
                    stroke={ring.color || '#10b981'}
                    strokeWidth="7"
                    strokeLinecap="round"
                    initial={{ strokeDasharray: `0 ${circ}` }}
                    animate={{ strokeDasharray: `${dash} ${circ}` }}
                    transition={{ duration: 0.7, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                  />
                </g>
              );
            })}
          </svg>
        </div>

        <div className="flex-1 w-full space-y-2.5">
          {rings.map((ring) => (
            <div key={ring.label} className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 text-zinc-300 truncate">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: ring.color || '#10b981' }}
                />
                <span className="truncate">{ring.label}</span>
              </span>
              <span className="font-mono font-semibold text-white">
                {Math.round(Number(ring.percentage) || 0)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      {(footerLeft || footerRight) && (
        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-zinc-400">
          <span>{footerLeft}</span>
          <span className="text-zinc-200">{footerRight}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Proportional horizontal bars (Top Cities / Regional Reach).
 */
export function ProportionalBarList({
  title,
  subtitle,
  items = [], // [{ label, share, countLabel }]
  emptyText = 'No verified geographic records yet.',
  footerLeft,
  footerRight,
  className = '',
}) {
  return (
    <div
      className={`rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-4 ${className}`}
    >
      <div>
        <h3 className="font-display text-base font-bold text-white tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
      </div>

      {items.length === 0 ? (
        <div className="py-8 text-center text-xs text-zinc-500 font-mono my-auto">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-3 my-auto">
          {items.map((item, idx) => {
            const share = Math.min(100, Math.max(0, Number(item.share) || 0));
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="text-zinc-200 font-medium truncate">{item.label}</span>
                  <div className="flex items-center gap-3 font-mono shrink-0">
                    {item.countLabel && (
                      <span className="text-zinc-500 text-[11px]">{item.countLabel}</span>
                    )}
                    <span className="text-white font-semibold w-9 text-right">{share}%</span>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-zinc-900 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${share}%` }}
                    transition={{ duration: 0.6, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className="h-full rounded-full bg-emerald-500"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {(footerLeft || footerRight) && (
        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-zinc-400">
          <span>{footerLeft}</span>
          <span className="text-emerald-400">{footerRight}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Horizontal step-drop funnel bar chart.
 */
export function FunnelProgressCard({
  title,
  subtitle,
  stages = [], // [{ label, valueLabel, percentage, note }]
  footerLeft,
  footerRight,
  className = '',
}) {
  return (
    <div
      className={`rounded-xl border border-white/[0.08] bg-[#111113] p-5 flex flex-col justify-between gap-4 ${className}`}
    >
      <div>
        <h3 className="font-display text-base font-bold text-white tracking-tight">{title}</h3>
        {subtitle && <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>}
      </div>

      <div className="space-y-3.5 my-auto">
        {stages.map((stage, idx) => {
          const pct = Math.min(100, Math.max(0, Number(stage.percentage) || 0));
          return (
            <div key={stage.label} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-zinc-200 font-medium">{stage.label}</span>
                <span className="font-mono text-[11px] text-zinc-400">
                  <strong className="text-white">{stage.valueLabel}</strong>
                  {stage.note ? ` · ${stage.note}` : ''}
                </span>
              </div>
              <div className="w-full h-2.5 rounded bg-zinc-900 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.65, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="h-full rounded bg-emerald-500"
                  style={{ opacity: Math.max(0.45, 1 - idx * 0.14) }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {(footerLeft || footerRight) && (
        <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] font-mono text-zinc-400">
          <span>{footerLeft}</span>
          <span className="text-zinc-200">{footerRight}</span>
        </div>
      )}
    </div>
  );
}

/**
 * Architectural inline status indicator (sharp geometric mark + crisp label, zero boxed pill chrome).
 */
export function StatusPill({ status, tone = 'neutral', className = '' }) {
  const styles = {
    emerald: { mark: 'bg-emerald-400 rotate-45', text: 'text-emerald-300' },
    amber: { mark: 'bg-zinc-300', text: 'text-zinc-200' },
    rose: { mark: 'bg-rose-400 rotate-45', text: 'text-rose-300' },
    purple: { mark: 'bg-zinc-400', text: 'text-zinc-300' },
    cyan: { mark: 'bg-zinc-300 rotate-45', text: 'text-zinc-200' },
    neutral: { mark: 'bg-zinc-500', text: 'text-zinc-400' },
  };
  const cfg = styles[tone] || styles.neutral;
  return (
    <span
      className={`inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap ${cfg.text} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-[1px] shrink-0 ${cfg.mark}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
