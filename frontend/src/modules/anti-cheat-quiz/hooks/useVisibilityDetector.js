import { useState, useEffect } from 'react';

export function useVisibilityDetector() {
  const [isTabVisible, setIsTabVisible] = useState(!document.hidden);
  const [blurCount, setBlurCount] = useState(0);

  useEffect(() => {
    const handleVisibilityChange = () => {
      const visible = !document.hidden;
      setIsTabVisible(visible);
      if (!visible) setBlurCount((prev) => prev + 1);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  return { isTabVisible, blurCount };
}
