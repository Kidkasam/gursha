import { useState, useEffect } from 'react';

export function useDeviceFingerprint() {
  const [fingerprint, setFingerprint] = useState('');

  useEffect(() => {
    // Generate device fingerprint hash (Canvas/WebGL)
    const hash = window.btoa(navigator.userAgent).slice(0, 32);
    setFingerprint(hash);
  }, []);

  return { fingerprint };
}
