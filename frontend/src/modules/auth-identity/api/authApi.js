import { apiClient } from '@/shared/utils';

export async function loginApi(credentials) {
  const response = await apiClient.post('/auth/login', credentials);
  return response.data;
}

export async function registerApi(payload) {
  const response = await apiClient.post('/auth/register', payload);
  return response.data;
}

export async function sendOtpApi(phone) {
  const response = await apiClient.post('/auth/otp/send', { phone });
  return response.data;
}

export async function updateDemographicsApi(demographics) {
  const response = await apiClient.put('/auth/demographics', demographics);
  return response.data;
}
