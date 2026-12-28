/**
 * Allow only HTTPS external URLs, strict single-leading-slash relative paths,
 * or same-origin URLs (needed when local HTTP dev uses mock checkout links).
 */
export function resolveSafeExternalUrl(rawUrl, currentOrigin = null) {
  const trimmed = String(rawUrl ?? '').trim();
  // eslint-disable-next-line no-control-regex
  if (!trimmed || /[\u0000-\u001F\u007F]/.test(trimmed)) {
    return null;
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.length > 1 && (trimmed[1] === '/' || trimmed[1] === '\\')) {
      return null;
    }
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return parsed.href;
    }

    const origin =
      currentOrigin ??
      (typeof window !== 'undefined' && window.location ? window.location.origin : null);

    if (parsed.protocol === 'http:' && origin && parsed.origin === origin) {
      return parsed.href;
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Safely open an external checkout or redirect URL in a new tab with noopener,noreferrer.
 */
export function openSafeExternalUrl(rawUrl) {
  const safe = resolveSafeExternalUrl(rawUrl);
  if (!safe || typeof window === 'undefined') {
    return false;
  }

  window.open(safe, '_blank', 'noopener,noreferrer');
  return true;
}
