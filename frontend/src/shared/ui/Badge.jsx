import React from 'react';

export default function Badge({
  children,
  variant = 'default',
  className = '',
}) {
  const variants = {
    default: 'border-zinc-600 text-zinc-300',
    success: 'border-emerald-500 text-emerald-400',
    warning: 'border-zinc-400 text-zinc-200',
    danger: 'border-rose-400 text-rose-300',
    info: 'border-zinc-500 text-zinc-300',
  };

  return (
    <span
      className={`inline-flex items-center border-l-2 pl-2 text-[11px] font-mono uppercase tracking-[0.1em] ${
        variants[variant] || variants.default
      } ${className}`}
    >
      {children}
    </span>
  );
}
