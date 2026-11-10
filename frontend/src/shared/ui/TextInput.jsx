import React from 'react';

export default function TextInput({
  label,
  value,
  onChange,
  type = 'text',
  placeholder = '',
  error = '',
  disabled = false,
  className = '',
  ...props
}) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label className="text-xs font-semibold text-slate-700 uppercase tracking-wider">
          {label}
        </label>
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 bg-white placeholder-slate-400 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${
          error
            ? 'border-red-400 focus:border-red-500 focus:ring-red-500/20'
            : 'border-slate-200 hover:border-slate-300 focus:border-emerald-600'
        } ${disabled ? 'bg-slate-50 text-slate-400 cursor-not-allowed' : ''} ${className}`}
        {...props}
      />
      {error && <span className="text-[11px] font-medium text-red-600">{error}</span>}
    </div>
  );
}
