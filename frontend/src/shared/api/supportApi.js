import { apiClient } from '@/shared/utils';

export async function submitSupportTicketApi(payload) {
  const response = await apiClient.post('/support/contact', payload);
  return response.data;
}
