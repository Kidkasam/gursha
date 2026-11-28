import React, { useEffect, useRef } from 'react';

/**
 * TextInput with transitions.dev 12-error-state-shake tactile feedback.
 */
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
  const inputRef = useRef(null);
  const prevErrorRef = useRef('');

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;

    if (error && error !== prevErrorRef.current) {
      el.classList.remove('is-shaking');
      void el.offsetWidth;
      el.classList.add('is-shaking');

      const cs = getComputedStyle(document.documentElement);
      const durA = parseFloat(cs.getPropertyValue('--shake-dur-a')) || 80;
      const durB = parseFloat(cs.getPropertyValue('--shake-dur-b')) || 60;
      const shakeMs = durA * 2 + durB * 2 + 20;

      const timer = setTimeout(() => {
        el.classList.remove('is-shaking');
      }, shakeMs);

      prevErrorRef.current = error;
      return () => clearTimeout(timer);
    }

    if (!error) {
      prevErrorRef.current = '';
    }
  }, [error]);

  return (
    <div className={`t-input-wrap flex flex-col gap-1.5 w-full ${error ? 'is-error' : ''}`}>
      {label && (
        <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
          {label}
        </label>
      )}
      <input
        ref={inputRef}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className={`t-input rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-white bg-[#080a0f] placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 ${
          error
            ? 'is-error border-red-500 focus:border-red-500 focus:ring-red-500/20'
            : 'border-white/[0.09] hover:border-white/[0.18] focus:border-emerald-500'
        } ${disabled ? 'bg-slate-900 text-slate-500 cursor-not-allowed border-white/[0.05]' : ''} ${className}`}
        {...props}
      />
      {error && (
        <span className="t-error-msg text-[11px] font-medium text-red-400">
          {error}
        </span>
      )}
    </div>
  );
}
