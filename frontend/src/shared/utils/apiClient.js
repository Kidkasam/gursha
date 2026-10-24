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

// Attach Bearer token from localStorage if available
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('gursha_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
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
