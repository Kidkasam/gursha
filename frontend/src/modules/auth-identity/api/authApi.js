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

export async function sendEmailVerificationApi() {
  const response = await apiClient.post('/auth/email/verification-notification', {});
  return response.data;
}

export async function verifyEmailTokenApi({ uid, token, email }) {
  const response = await apiClient.post('/auth/email/verify', { uid, token, email });
  return response.data;
}

export async function fetchAdminUsersApi(params = {}) {
  const response = await apiClient.get('/auth/admin/users', { params });
  return response.data;
}

export async function updateAdminUserRoleApi(userId, payload) {
  const response = await apiClient.patch(`/auth/admin/users/${userId}/role`, payload);
  return response.data;
}

export async function updateAdminUserSuspensionApi(userId, payload) {
  const response = await apiClient.patch(`/auth/admin/users/${userId}/suspension`, payload);
  return response.data;
}

export async function submitAdvertiserKybApi(formData) {
  const response = await apiClient.post('/auth/advertiser/kyb', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}

export async function fetchAdvertiserKybDocumentBlobApi(userId) {
  const response = await apiClient.get(`/auth/advertiser/kyb/${userId}/document`, {
    responseType: 'blob',
  });
  return response.data;
}

export async function reviewAdminAdvertiserKybApi(userId, payload) {
  const response = await apiClient.patch(`/auth/admin/users/${userId}/kyb`, payload);
  return response.data;
}
