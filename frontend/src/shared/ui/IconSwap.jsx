import React from 'react';

/**
 * transitions.dev 09-icon-swap — blurred grid-cell cross-fade between two icons.
 */
export default function IconSwap({ state = 'a', iconA, iconB, className = '' }) {
  return (
    <span className={`t-icon-swap ${className}`} data-state={state === 'b' ? 'b' : 'a'}>
      <span className="t-icon" data-icon="a">
        {iconA}
      </span>
      <span className="t-icon" data-icon="b">
        {iconB}
      </span>
    </span>
  );
}
