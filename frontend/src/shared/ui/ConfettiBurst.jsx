import React from 'react';

const PARTICLES = [
  { tx: '-85px', ty: '-72px', rot: '-160deg', color: '#10b981', size: 'w-2 h-2 rounded-full', delay: '0ms' },
  { tx: '78px', ty: '-68px', rot: '180deg', color: '#f59e0b', size: 'w-2.5 h-1.5 rounded-sm', delay: '30ms' },
  { tx: '-50px', ty: '-95px', rot: '220deg', color: '#2dd4bf', size: 'w-2 h-2 rounded-sm', delay: '60ms' },
  { tx: '48px', ty: '-98px', rot: '-210deg', color: '#fbbf24', size: 'w-2 h-2 rounded-full', delay: '20ms' },
  { tx: '-110px', ty: '-24px', rot: '140deg', color: '#34d399', size: 'w-2.5 h-1.5 rounded-full', delay: '40ms' },
  { tx: '108px', ty: '-22px', rot: '-140deg', color: '#a855f7', size: 'w-2 h-2 rounded-sm', delay: '50ms' },
  { tx: '-74px', ty: '42px', rot: '260deg', color: '#f59e0b', size: 'w-2 h-2 rounded-full', delay: '70ms' },
  { tx: '72px', ty: '46px', rot: '-250deg', color: '#10b981', size: 'w-2.5 h-1.5 rounded-sm', delay: '30ms' },
  { tx: '-18px', ty: '-105px', rot: '300deg', color: '#fbbf24', size: 'w-2 h-2 rounded-sm', delay: '10ms' },
  { tx: '22px', ty: '-102px', rot: '-280deg', color: '#22d3ee', size: 'w-1.5 h-1.5 rounded-full', delay: '50ms' },
  { tx: '-98px', ty: '-52px', rot: '175deg', color: '#a855f7', size: 'w-2 h-1.5 rounded-sm', delay: '80ms' },
  { tx: '96px', ty: '-55px', rot: '-190deg', color: '#34d399', size: 'w-2 h-2 rounded-full', delay: '45ms' },
  { tx: '-34px', ty: '58px', rot: '210deg', color: '#2dd4bf', size: 'w-1.5 h-1.5 rounded-full', delay: '65ms' },
  { tx: '38px', ty: '56px', rot: '-210deg', color: '#fbbf24', size: 'w-2 h-1.5 rounded-sm', delay: '35ms' },
];

/**
 * Lightweight zero-dependency Ethiopian palette celebration particle burst.
 */
export default function ConfettiBurst({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 flex items-center justify-center overflow-visible ${className}`}
    >
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className={`absolute ${p.size} animate-confetti`}
          style={{
            backgroundColor: p.color,
            animationDelay: p.delay,
            '--tx': p.tx,
            '--ty': p.ty,
            '--rot': p.rot,
          }}
        />
      ))}
    </div>
  );
}
