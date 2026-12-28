import React from 'react';
import { IconCheckCircle, IconAlertCircle, IconInfo, IconX } from './icons';

/**
 * Toast notification powered by transitions.dev 22-toast open/close asymmetry (350ms in / 250ms out).
 */
export default function Toast({ message, type = 'info', open = true, onClose }) {
  if (!message) return null;

  const typeConfig = {
    success: {
      bg: 'bg-[#0e121b]/95 border-emerald-500/35 text-slate-100 shadow-2xl shadow-emerald-950/50',
      iconBg: 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30',
      icon: <IconCheckCircle className="w-4 h-4" />,
    },
    error: {
      bg: 'bg-[#0e121b]/95 border-red-500/35 text-slate-100 shadow-2xl shadow-red-950/50',
      iconBg: 'bg-red-500/15 text-red-400 border border-red-500/30',
      icon: <IconAlertCircle className="w-4 h-4" />,
    },
    info: {
      bg: 'bg-[#0e121b]/95 border-white/[0.12] text-slate-100 shadow-2xl',
      iconBg: 'bg-white/[0.06] text-slate-300 border border-white/[0.1]',
      icon: <IconInfo className="w-4 h-4" />,
    },
    warning: {
      bg: 'bg-[#0e121b]/95 border-amber-500/35 text-slate-100 shadow-2xl shadow-amber-950/50',
      iconBg: 'bg-amber-500/15 text-amber-400 border border-amber-500/30',
      icon: <IconAlertCircle className="w-4 h-4" />,
    },
  };

  const current = typeConfig[type] || typeConfig.info;
  const isAssertive = type === 'error' || type === 'warning';

  return (
    <div
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={`t-toast ${open ? 'is-open' : ''} fixed top-5 right-5 z-[70] flex flex-col max-w-sm sm:max-w-md w-full pointer-events-auto`}
    >
      <div className={`relative flex items-center gap-3 p-3.5 rounded-xl border ${current.bg} backdrop-blur-xl`}>
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${current.iconBg}`}>
          {current.icon}
        </div>
        <div className="flex-1 pr-2">
          <p className="text-xs font-semibold text-slate-100 leading-snug">
            {message}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close notification"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/[0.08] transition-colors"
          >
            <IconX className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
