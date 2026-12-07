import { apiClient, ensureCsrfCookie } from '@/shared/utils';

export async function registerApi(payload) {
  await ensureCsrfCookie(true);
  const response = await apiClient.post('/auth/register', payload);
  return response.data;
}

export async function loginApi(credentials) {
  await ensureCsrfCookie(true);
  const response = await apiClient.post('/auth/login', credentials);
  return response.data;
}

export async function forgotPasswordApi(payload) {
  await ensureCsrfCookie(true);
  const response = await apiClient.post('/auth/forgot-password', payload);
  return response.data;
}

export async function resetPasswordApi(payload) {
  await ensureCsrfCookie(true);
  const response = await apiClient.post('/auth/reset-password', payload);
  return response.data;
}

export async function changePasswordApi(payload) {
  const response = await apiClient.post('/auth/change-password', payload);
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

export async function logoutApi() {
  const response = await apiClient.post('/auth/logout', {});
  return response.data;
}

export async function updateDemographicsApi(payload) {
  const response = await apiClient.put('/auth/demographics', payload);
  return response.data;
}
