import { useState, useEffect } from 'react';

export function useCountdownTimer(initialSeconds = 15, isActive = false) {
  const [secondsRemaining, setSecondsRemaining] = useState(initialSeconds);

  useEffect(() => {
    if (!isActive) return;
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

  return { secondsRemaining };
}
