import axios from 'axios';

let inMemoryAuthToken = null;
let csrfBootPromise = null;

if (typeof window !== 'undefined') {
  // Purge legacy localStorage bearer tokens once HttpOnly cookie sessions are active
  localStorage.removeItem('gursha_token');
}

export function setAuthToken(token) {
  inMemoryAuthToken = token || null;
}

export function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem_${Date.now()}_${Math.random().toString(16).slice(2, 14)}`;
}

function hasXsrfCookie() {
  if (typeof document === 'undefined') return true;
  return document.cookie.split(';').some((pair) => pair.trim().startsWith('XSRF-TOKEN='));
}

export async function ensureCsrfCookie(force = false) {
  if (!force && hasXsrfCookie()) {
    return;
  }

  if (!csrfBootPromise) {
    csrfBootPromise = axios
      .get('/sanctum/csrf-cookie', {
        withCredentials: true,
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
        },
      })
      .finally(() => {
        csrfBootPromise = null;
      });
  }

  await csrfBootPromise;
}

const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

// Attach CSRF cookie, memory token (if non-cookie API mode), Device Fingerprint, and locale
apiClient.interceptors.request.use(async (config) => {
  const method = (config.method || 'get').toLowerCase();
  if (!['get', 'head', 'options'].includes(method)) {
    await ensureCsrfCookie();
  }

  // Let browser XHR compute multipart/form-data boundary cleanly for FormData uploads
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers?.setContentType === 'function') {
      config.headers.setContentType(false, true);
    } else if (config.headers) {
      config.headers['Content-Type'] = false;
    }
  }

  if (inMemoryAuthToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }

  const fingerprint = typeof window !== 'undefined' ? localStorage.getItem('gursha_device_fingerprint') : null;
  if (fingerprint) {
    config.headers['X-Device-Fingerprint'] = fingerprint;
  }

  const lang = (typeof window !== 'undefined' && localStorage.getItem('gursha_lang')) || 'en';
  config.headers['Accept-Language'] = lang;

  return config;
});

/**
 * Flatten Laravel 422 validation errors map ({ field: ['msg'] }) into { field: 'msg' }.
 */
export function extractApiFieldErrors(err) {
  const raw = err?.response?.data?.errors;
  if (!raw || typeof raw !== 'object') return {};

  const out = {};
  for (const [key, val] of Object.entries(raw)) {
    const first = Array.isArray(val) ? val[0] : val;
    if (first) out[key] = String(first);
  }
  return out;
}

/**
 * Return the most specific validation/server error message from an Axios error response.
 */
export function extractApiErrorMessage(err, fallback = '') {
  const fieldErrs = extractApiFieldErrors(err);
  const firstField = Object.values(fieldErrs)[0];
  if (firstField) return firstField;

  const dataMsg = err?.response?.data?.message;
  if (typeof dataMsg === 'string' && dataMsg.trim()) return dataMsg;

  return fallback;
}

// Clear stale client user cache on 401 Unauthenticated
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      inMemoryAuthToken = null;
      localStorage.removeItem('gursha_token');
      localStorage.removeItem('gursha_user');
    }
    return Promise.reject(error);
  }
);

export default apiClient;
