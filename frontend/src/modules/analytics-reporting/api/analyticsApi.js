import { apiClient } from '@/shared/utils';

export async function fetchCampaignAnalyticsApi(campaignId, days = 30) {
  const response = await apiClient.get(`/analytics/campaign/${campaignId}`, {
    params: { days },
  });
  return response.data;
}

export async function fetchAdminOverviewApi(days = 30) {
  const response = await apiClient.get('/analytics/admin/overview', {
    params: { days },
  });
  return response.data;
}
