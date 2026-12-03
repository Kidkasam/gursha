import axios from 'axios';

const apiClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
  withCredentials: true,
});

// Attach Bearer token and Device Fingerprint header
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('gursha_token');
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  const fingerprint = localStorage.getItem('gursha_device_fingerprint');
  if (fingerprint) {
    config.headers['X-Device-Fingerprint'] = fingerprint;
  }

  const lang = localStorage.getItem('gursha_lang') || 'en';
  config.headers['Accept-Language'] = lang;

  return config;
});

// Auto-handle 401 Unauthenticated
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('gursha_token');
      localStorage.removeItem('gursha_user');
    }
    return Promise.reject(error);
  }
);

export default apiClient;
