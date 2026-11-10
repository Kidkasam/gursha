import React from 'react';
import { IconCheckCircle, IconAlertCircle, IconInfo, IconX } from './icons';

export default function Toast({ message, type = 'info', onClose }) {
  if (!message) return null;

  const typeConfig = {
    success: {
      bg: 'bg-white border-emerald-200 text-slate-900 shadow-card-hover',
      iconBg: 'bg-emerald-50 text-emerald-600 border border-emerald-200',
      icon: <IconCheckCircle className="w-4 h-4" />,
      accent: 'bg-emerald-600',
      title: 'Success',
    },
    error: {
      bg: 'bg-white border-red-200 text-slate-900 shadow-card-hover',
      iconBg: 'bg-red-50 text-red-600 border border-red-200',
      icon: <IconAlertCircle className="w-4 h-4" />,
      accent: 'bg-red-600',
      title: 'Error',
    },
    info: {
      bg: 'bg-white border-slate-200 text-slate-900 shadow-card-hover',
      iconBg: 'bg-slate-50 text-slate-700 border border-slate-200',
      icon: <IconInfo className="w-4 h-4" />,
      accent: 'bg-slate-900',
      title: 'Notice',
    },
    warning: {
      bg: 'bg-white border-amber-200 text-slate-900 shadow-card-hover',
      iconBg: 'bg-amber-50 text-amber-700 border border-amber-200',
      icon: <IconAlertCircle className="w-4 h-4" />,
      accent: 'bg-amber-500',
      title: 'Warning',
    },
  };

  const current = typeConfig[type] || typeConfig.info;

  return (
    <div className="fixed top-5 right-5 z-50 flex flex-col max-w-sm sm:max-w-md w-full animate-fade-in pointer-events-auto">
      <div className={`relative flex items-center gap-3 p-3.5 rounded-2xl border shadow-lg ${current.bg} backdrop-blur-md`}>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${current.iconBg}`}>
          {current.icon}
        </div>
        <div className="flex-1 pr-2">
          <p className="text-xs font-semibold text-slate-900 leading-snug">
            {message}
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <IconX className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
