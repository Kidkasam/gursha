import { useState, useEffect, useCallback } from 'react';

export function useCountdownTimer(initialSeconds = 15, isActive = false) {
  const [secondsRemaining, setSecondsRemaining] = useState(initialSeconds);

  useEffect(() => {
    if (!isActive) {
      setSecondsRemaining(initialSeconds);
      return;
    }

    setSecondsRemaining(initialSeconds);
    const interval = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isActive, initialSeconds]);

  const reset = useCallback(() => {
    setSecondsRemaining(initialSeconds);
  }, [initialSeconds]);

  const progressPercent = Math.max(0, Math.min(100, (secondsRemaining / initialSeconds) * 100));
  const isExpired = secondsRemaining === 0;

  return { secondsRemaining, isExpired, progressPercent, reset };
}
