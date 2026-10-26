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

export async function getMeApi() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}

export async function logoutApi() {
  const response = await apiClient.post('/auth/logout');
  return response.data;
}

export async function updateDemographicsApi(payload) {
  const response = await apiClient.put('/auth/demographics', payload);
  return response.data;
}
