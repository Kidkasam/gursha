import { apiClient } from '@/shared/utils';

export async function registerApi(payload) {
  const response = await apiClient.post('/auth/register', payload);
  return response.data;
}

export async function loginApi(credentials) {
  const response = await apiClient.post('/auth/login', credentials);
  return response.data;
}

export async function sendOtpApi(phone) {
  const response = await apiClient.post('/auth/otp/send', { phone });
  return response.data;
}

export async function verifyOtpApi({ phone, code }) {
  const response = await apiClient.post('/auth/otp/verify', { phone, code });
  return response.data;
}

export async function startTelegramVerifyApi(phone) {
  const response = await apiClient.post('/auth/telegram/start', { phone });
  return response.data;
}

export async function getTelegramVerifyStatusApi(token) {
  const response = await apiClient.get('/auth/telegram/status', {
    params: { token },
  });
  return response.data;
}

export async function getMeApi() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}

export async function logoutApi(tokenOverride = null) {
  const token = tokenOverride || localStorage.getItem('gursha_token');
  const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
  const response = await apiClient.post('/auth/logout', {}, headers ? { headers } : undefined);
  return response.data;
}

export async function updateDemographicsApi(payload) {
  const response = await apiClient.put('/auth/demographics', payload);
  return response.data;
}
