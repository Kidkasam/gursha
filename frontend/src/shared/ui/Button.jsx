import React from 'react';

export default function Button({
  children,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  className = '',
}) {
  const baseClasses =
    'relative inline-flex items-center justify-center font-semibold transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/30 focus-visible:ring-offset-1';

  const sizes = {
    sm: 'px-2.5 py-1 text-xs gap-1.5 rounded-lg',
    md: 'px-3.5 py-2 text-xs sm:text-sm gap-2 rounded-xl',
    lg: 'px-5 py-2.5 text-sm sm:text-base gap-2.5 rounded-xl',
  };

  const variants = {
    primary:
      'bg-emerald-600 text-white hover:bg-emerald-500 active:bg-emerald-700 active:scale-[0.98] shadow-xs hover:shadow-sm disabled:opacity-50 disabled:active:scale-100 disabled:cursor-not-allowed disabled:shadow-none',
    secondary:
      'bg-slate-800 hover:bg-slate-700 text-slate-200 active:bg-slate-850 active:scale-[0.98] border border-slate-700 disabled:opacity-50 disabled:active:scale-100 disabled:cursor-not-allowed',
    outline:
      'border border-slate-700 hover:border-slate-600 bg-slate-900/60 text-slate-300 hover:bg-slate-800 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 disabled:cursor-not-allowed',
    ghost:
      'text-slate-400 hover:text-white hover:bg-slate-800/80 active:bg-slate-800 active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100 disabled:cursor-not-allowed',
    danger:
      'bg-red-600 text-white hover:bg-red-500 active:bg-red-700 active:scale-[0.98] shadow-xs disabled:opacity-50 disabled:active:scale-100 disabled:cursor-not-allowed',
  };

  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={`${baseClasses} ${sizes[size] || sizes.md} ${variants[variant] || variants.primary} ${
        isDisabled ? 'cursor-not-allowed' : 'cursor-pointer'
      } ${className}`}
    >
      {loading && (
        <svg
          className="animate-spin -ml-0.5 h-3.5 w-3.5 text-current"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}
