import { apiClient } from '@/shared/utils';

export async function requestWithdrawalApi(payload) {
  const response = await apiClient.post('/payouts/withdraw', payload);
  return response.data;
}

export async function fetchPayoutQueueApi() {
  const response = await apiClient.get('/payouts/admin/queue');
  return response.data;
}

export async function approvePayoutApi(id) {
  const response = await apiClient.post(`/payouts/admin/${id}/approve`);
  return response.data;
}

export async function rejectPayoutApi(id) {
  const response = await apiClient.post(`/payouts/admin/${id}/reject`);
  return response.data;
}
