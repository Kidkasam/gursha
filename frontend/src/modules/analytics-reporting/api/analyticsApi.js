import { apiClient } from '@/shared/utils';

export async function fetchCampaignAnalyticsApi(campaignId) {
  const response = await apiClient.get(`/analytics/campaign/${campaignId}`);
  return response.data;
}

export async function fetchAdminOverviewApi() {
  const response = await apiClient.get('/analytics/admin/overview');
  return response.data;
}
