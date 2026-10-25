import React from 'react';

export default function Toast({ message, type = 'info', onClose }) {
  if (!message) return null;

  const typeConfig = {
    success: {
      bg: 'bg-emerald-600 border-emerald-500',
      icon: '✓',
      title: 'Success',
    },
    error: {
      bg: 'bg-red-600 border-red-500',
      icon: '✕',
      title: 'Error',
    },
    info: {
      bg: 'bg-slate-900 border-slate-700',
      icon: 'ℹ',
      title: 'Notice',
    },
    warning: {
      bg: 'bg-amber-600 border-amber-500',
      icon: '!',
      title: 'Warning',
    },
  };

  const current = typeConfig[type] || typeConfig.info;

  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 text-white rounded-xl shadow-2xl border backdrop-blur-md transition-all duration-300 animate-slide-in max-w-sm sm:max-w-md ${current.bg}`}>
      <span className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-xs font-black shrink-0">
        {current.icon}
      </span>
      <div className="flex-1 text-sm font-medium pr-2">
        {message}
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="text-white/70 hover:text-white text-xs font-bold p-1 rounded hover:bg-white/10"
        >
          ✕
        </button>
      )}
    </div>
  );
}
