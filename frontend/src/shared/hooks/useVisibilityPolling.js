import { useEffect } from 'react';

/**
 * Periodically polls a refetch callback while the browser tab remains visible.
 */
export function useVisibilityPolling(callback, intervalMs = 30000, enabled = true) {
  useEffect(() => {
    if (!enabled || typeof callback !== 'function') return undefined;

    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      callback();
    }, intervalMs);

    return () => clearInterval(timer);
  }, [callback, intervalMs, enabled]);
}
