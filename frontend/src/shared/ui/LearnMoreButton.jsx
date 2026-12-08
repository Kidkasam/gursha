import React from 'react';

/**
 * transitions.dev 24-learn-more-hover — Chevron smoothly spreads into a directional arrow on hover.
 */
export default function LearnMoreButton({ children, onClick, className = '', type = 'button' }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`t-learn inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-400 hover:text-emerald-300 transition-colors cursor-pointer ${className}`}
    >
      <span>{children}</span>
      <span className="t-learn-chevron" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            className="t-learn-arm t-learn-arm-top"
            d="M6 4L10 8"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            className="t-learn-arm t-learn-arm-bot"
            d="M10 8L6 12"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      </span>
    </button>
  );
}
