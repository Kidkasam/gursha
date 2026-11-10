import React from 'react';

export default function Badge({
  children,
  variant = 'default',
  className = '',
}) {
  const variants = {
    default: 'bg-slate-100 text-slate-800 border-slate-200/80',
    success: 'bg-emerald-50 text-emerald-800 border-emerald-200/60',
    warning: 'bg-amber-50 text-amber-900 border-amber-200/60',
    danger: 'bg-red-50 text-red-800 border-red-200/60',
    info: 'bg-sky-50 text-sky-800 border-sky-200/60',
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
        variants[variant] || variants.default
      } ${className}`}
    >
      {children}
    </span>
  );
}
