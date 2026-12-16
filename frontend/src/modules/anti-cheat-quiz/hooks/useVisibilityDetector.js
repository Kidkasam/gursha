import { useState, useEffect, useCallback } from 'react';

export function useVisibilityDetector() {
  const [isTabVisible, setIsTabVisible] = useState(
    () => (typeof document !== 'undefined' ? !document.hidden : true)
  );
  const [blurCount, setBlurCount] = useState(0);

  useEffect(() => {
    const handleVisibilityChange = () => {
      const visible = !document.hidden;
      setIsTabVisible(visible);
      if (!visible) {
        setBlurCount((prev) => prev + 1);
      }
    };

    const handleWindowBlur = () => {
      setIsTabVisible(false);
      setBlurCount((prev) => prev + 1);
    };

    const handleWindowFocus = () => {
      if (!document.hidden) {
        setIsTabVisible(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  const resetBlurs = useCallback(() => setBlurCount(0), []);

  return { isTabVisible, blurCount, resetBlurs };
}
