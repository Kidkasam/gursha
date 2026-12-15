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

export async function fetchAdminDepositsApi(params = {}) {
  const response = await apiClient.get('/campaigns/admin/deposits', { params });
  return response.data;
}

export async function approveAdminDepositApi(depositId, adminNote) {
  const response = await apiClient.post(`/campaigns/admin/deposits/${depositId}/approve`, {
    ...(adminNote ? { admin_note: adminNote } : {}),
  });
  return response.data;
}

export async function rejectAdminDepositApi(depositId, reason) {
  const response = await apiClient.post(`/campaigns/admin/deposits/${depositId}/reject`, {
    reason,
  });
  return response.data;
}

export async function autoVerifyAdminDepositApi(depositId, adminNote) {
  const response = await apiClient.post(`/campaigns/admin/deposits/${depositId}/auto-verify`, {
    ...(adminNote ? { admin_note: adminNote } : {}),
  });
  return response.data;
}
