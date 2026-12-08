const CHUNK_RELOAD_KEY = 'gursha_chunk_reload_at';

export function isChunkLoadError(err) {
  const msg = String(err?.message || err || '');
  return /Failed to fetch dynamically imported module|Importing a module script failed|Loading chunk/i.test(
    msg
  );
}

/**
 * Triggers a single safe page reload when a new Vite build replaces hashed chunk files
 * while an older browser tab is still open. Guarded by a 10s cooldown to prevent loops.
 */
export function reloadOnceForStaleChunk() {
  try {
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || 0);
    if (Date.now() - last > 10_000) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
      window.location.reload();
      return true;
    }
  } catch {
    // Ignore storage access failures in private/restricted browsers
  }

  return false;
}
