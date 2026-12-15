import { apiClient } from '@/shared/utils';

export async function fetchSupportTicketsApi(params = {}) {
  const response = await apiClient.get('/admin/support-tickets', { params });
  return response.data;
}

export async function updateSupportTicketApi(ticketId, payload) {
  const response = await apiClient.patch(`/admin/support-tickets/${ticketId}`, payload);
  return response.data;
}

export async function fetchAuditLogsApi(params = {}) {
  const response = await apiClient.get('/admin/audit-logs', { params });
  return response.data;
}
