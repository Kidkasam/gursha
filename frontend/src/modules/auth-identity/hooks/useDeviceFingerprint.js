import { useState, useEffect } from 'react';

/**
 * Generate a deterministic client hardware & canvas signature hash.
 */
export function generateDeviceFingerprint() {
  const cached = localStorage.getItem('gursha_device_fingerprint');
  if (cached && cached.length >= 16) {
    return cached;
  }

  try {
    const components = [];

    // 1. Hardware & Screen Characteristics
    components.push(window.screen.width || 0);
    components.push(window.screen.height || 0);
    components.push(window.screen.colorDepth || 0);
    components.push(navigator.hardwareConcurrency || 4);
    components.push(navigator.language || 'en');
    components.push(Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Addis_Ababa');

    // 2. WebGL GPU Graphics Signature
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugInfo) {
          components.push(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL));
          components.push(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL));
        }
      }
    } catch {
      // Graceful fallback
    }

    // 3. 2D Canvas Geometry & Antialiasing Hash
    try {
      const canvas2d = document.createElement('canvas');
      canvas2d.width = 200;
      canvas2d.height = 50;
      const ctx = canvas2d.getContext('2d');
      if (ctx) {
        ctx.textBaseline = 'top';
        ctx.font = '14px Arial';
        ctx.fillStyle = '#f60';
        ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = '#069';
        ctx.fillText('Gursha,ET-2026', 2, 15);
        ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
        ctx.fillText('Gursha,ET-2026', 4, 17);
        components.push(canvas2d.toDataURL().slice(-40));
      }
    } catch {
      // Graceful fallback
    }

    // Create a 32-character hexadecimal digest from the combined components
    const rawString = components.join('###') + '::' + navigator.userAgent;
    let hash = 0;
    for (let i = 0; i < rawString.length; i++) {
      const char = rawString.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0; // Convert to 32bit integer
    }

    const hexDigest = 'fp_' + Math.abs(hash).toString(16).padStart(8, '0') + '_' + (components[0] || '1080') + 'x' + (components[1] || '1920');
    localStorage.setItem('gursha_device_fingerprint', hexDigest);
    return hexDigest;
  } catch {
    const fallback = 'fp_dev_' + Math.random().toString(36).padEnd(14, '0').substring(2, 14);
    localStorage.setItem('gursha_device_fingerprint', fallback);
    return fallback;
  }
}

export function useDeviceFingerprint() {
  const [fingerprint, setFingerprint] = useState(() => {
    return localStorage.getItem('gursha_device_fingerprint') || '';
  });

  useEffect(() => {
    const fp = generateDeviceFingerprint();
    setFingerprint(fp);
  }, []);

  return { fingerprint };
}
