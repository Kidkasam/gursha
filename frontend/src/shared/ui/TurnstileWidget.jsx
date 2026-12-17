import React, { useEffect, useRef, useState } from 'react';

/**
 * Cloudflare Turnstile Checkbox Widget
 *
 * Uses Cloudflare's privacy-first Turnstile challenge.
 * Default sitekey '1x00000000000000000000AA' is Cloudflare's official visible test key
 * which always passes and renders the authentic checkbox widget.
 */
export function isTurnstileRequired() {
  return import.meta.env?.VITE_CLOUDFLARE_TURNSTILE_ENABLED !== 'false';
}

export default function TurnstileWidget({
  onVerify,
  onExpire,
  onError,
  resetKey = 0,
  siteKey = import.meta.env?.VITE_CLOUDFLARE_TURNSTILE_SITE_KEY || '1x00000000000000000000AA',
  theme = 'dark',
  className = '',
}) {
  const containerRef = useRef(null);
  const widgetIdRef = useRef(null);
  const [isScriptLoaded, setIsScriptLoaded] = useState(false);

  // Keep callbacks in refs to prevent parent re-renders (e.g. typing passwords) from destroying the widget
  const onVerifyRef = useRef(onVerify);
  onVerifyRef.current = onVerify;

  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    // 1. Ensure Cloudflare Turnstile script is added to head
    const scriptId = 'cf-turnstile-script';
    let script = document.getElementById(scriptId);

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }

    // 2. Poll briefly until window.turnstile is available
    const checkInterval = setInterval(() => {
      if (window.turnstile && typeof window.turnstile.render === 'function') {
        clearInterval(checkInterval);
        setIsScriptLoaded(true);
      }
    }, 50);

    return () => {
      clearInterval(checkInterval);
    };
  }, []);

  useEffect(() => {
    if (!isScriptLoaded || !containerRef.current || !window.turnstile) return;

    // Only render if not already rendered
    if (widgetIdRef.current !== null) {
      return;
    }

    try {
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme,
        callback: (token) => {
          onVerifyRef.current?.(token);
        },
        'expired-callback': () => {
          onExpireRef.current?.();
        },
        'error-callback': (err) => {
          onExpireRef.current?.();
          onErrorRef.current?.(err);
        },
      });
    } catch (err) {
      console.warn('Turnstile render warning:', err);
    }

    return () => {
      if (widgetIdRef.current !== null && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // ignore cleanup errors
        }
        widgetIdRef.current = null;
      }
    };
  }, [isScriptLoaded, siteKey, theme]);

  // Reset single-use challenge after failed submissions so user can obtain a fresh token cleanly
  useEffect(() => {
    if (!resetKey || widgetIdRef.current === null || !window.turnstile?.reset) return;
    try {
      window.turnstile.reset(widgetIdRef.current);
    } catch {
      // ignore reset errors
    }
  }, [resetKey]);

  if (!isTurnstileRequired()) {
    return null;
  }

  return (
    <div className={`flex flex-col items-center justify-center my-2 ${className}`}>
      <div ref={containerRef} className="min-h-[65px] flex items-center justify-center" />
      {!isScriptLoaded && (
        <div className="flex items-center gap-2 text-xs text-slate-400 py-3 animate-pulse">
          <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          <span>Loading security check...</span>
        </div>
      )}
    </div>
  );
}
