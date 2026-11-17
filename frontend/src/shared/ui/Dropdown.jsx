import React from 'react';

export default function Dropdown({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  disabled = false,
  error = '',
  className = '',
  ...props
}) {
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {label && (
        <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          {label}
        </label>
      )}
      <div className="relative">
        <select
          value={value}
          onChange={onChange}
          disabled={disabled}
          className={`w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-white bg-slate-950 placeholder-slate-500 appearance-none pr-9 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${
            error
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
              : 'border-slate-800 hover:border-slate-700 focus:border-emerald-500'
          } ${disabled ? 'bg-slate-900 text-slate-500 cursor-not-allowed border-slate-850' : 'cursor-pointer'} ${className}`}
          {...props}
        >
          <option value="" disabled className="bg-slate-950 text-slate-400">
            {placeholder}
          </option>
          {options.map((opt) => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const lbl = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={val} value={val} className="bg-slate-900 text-white">
                {lbl}
              </option>
            );
          })}
        </select>
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-slate-500 text-xs">
          ▼
        </div>
      </div>
      {error && <span className="text-[11px] font-medium text-red-400">{error}</span>}
    </div>
  );
}
