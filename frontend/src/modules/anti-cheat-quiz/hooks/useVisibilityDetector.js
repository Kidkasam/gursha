import { useState, useEffect, useCallback, useRef } from 'react';

export function useVisibilityDetector() {
  const [isTabVisible, setIsTabVisible] = useState(
    () => (typeof document !== 'undefined' ? !document.hidden : true)
  );
  const [blurCount, setBlurCount] = useState(0);
  const isAwayRef = useRef(typeof document !== 'undefined' ? document.hidden : false);

  useEffect(() => {
    const markAway = () => {
      setIsTabVisible(false);
      if (!isAwayRef.current) {
        isAwayRef.current = true;
        setBlurCount((prev) => prev + 1);
      }
    };

    const markVisible = () => {
      if (!document.hidden) {
        isAwayRef.current = false;
        setIsTabVisible(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        markAway();
      } else {
        markVisible();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', markAway);
    window.addEventListener('focus', markVisible);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', markAway);
      window.removeEventListener('focus', markVisible);
    };
  }, []);

  const resetBlurs = useCallback(() => {
    isAwayRef.current = typeof document !== 'undefined' ? document.hidden : false;
    setBlurCount(0);
  }, []);

  return { isTabVisible, blurCount, resetBlurs };
}
