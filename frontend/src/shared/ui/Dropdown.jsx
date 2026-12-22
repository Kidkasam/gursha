import React from 'react';
import { IconChevronDown } from './icons';

export default function Dropdown({
  label,
  value,
  onChange,
  options = [],
  placeholder = 'Select an option',
  disabled = false,
  error = '',
  className = '',
  style,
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
          style={{
            WebkitAppearance: 'none',
            MozAppearance: 'none',
            appearance: 'none',
            backgroundImage: 'none',
            ...style,
          }}
          className={`w-full min-h-[42px] rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-white bg-[#09090b] placeholder-zinc-500 appearance-none pr-9 transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${
            error
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20'
              : 'border-white/[0.09] hover:border-white/[0.18] focus:border-emerald-500'
          } ${disabled ? 'bg-[#18181b] text-zinc-500 cursor-not-allowed border-white/[0.05]' : 'cursor-pointer'} ${className}`}
          {...props}
        >
          <option value="" disabled className="bg-[#09090b] text-zinc-500">
            {placeholder}
          </option>
          {options.map((opt) => {
            const val = typeof opt === 'object' ? opt.value : opt;
            const lbl = typeof opt === 'object' ? opt.label : opt;
            return (
              <option key={val} value={val} className="bg-[#111113] text-white">
                {lbl}
              </option>
            );
          })}
        </select>
        <div
          aria-hidden="true"
          className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none text-zinc-400"
        >
          <IconChevronDown className="w-4 h-4" />
        </div>
      </div>
      {error && <span className="text-[11px] font-medium text-red-400">{error}</span>}
    </div>
  );
}
