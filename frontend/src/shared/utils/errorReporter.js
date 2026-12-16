import apiClient from './apiClient.js';

const reportedFingerprints = new Set();

/**
 * Send sanitized frontend runtime exceptions to Laravel telemetry without interrupting the UI.
 */
export async function reportClientError({ error, component = 'ErrorBoundary' }) {
  try {
    const message = String(error?.message || error || 'Unexpected UI error').slice(0, 380);
    const route =
      typeof window !== 'undefined' ? window.location.pathname.slice(0, 180) : '/';
    const fingerprint = `${route}|${component}|${message}`;

    if (reportedFingerprints.has(fingerprint)) {
      return;
    }
    reportedFingerprints.add(fingerprint);

    const release =
      typeof import.meta !== 'undefined' && import.meta.env?.VITE_APP_RELEASE
        ? String(import.meta.env.VITE_APP_RELEASE)
        : undefined;

    await apiClient.post('/monitoring/client-error', {
      message,
      route,
      component,
      ...(release ? { release } : {}),
    });
  } catch {
    // Telemetry errors are intentionally swallowed.
  }
}
