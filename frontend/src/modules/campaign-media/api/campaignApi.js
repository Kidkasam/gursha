import { apiClient, createIdempotencyKey } from '@/shared/utils';

export async function fetchCampaignFeedApi() {
  const response = await apiClient.get('/campaigns/feed');
  return response.data;
}

export async function fetchManagedCampaignsApi() {
  const response = await apiClient.get('/campaigns/manage');
  return response.data;
}

export async function createCampaignApi(payload) {
  const response = await apiClient.post('/campaigns', payload);
  return response.data;
}

export async function topUpCampaignApi(payload) {
  const { idempotencyKey, ...body } = payload || {};
  const response = await apiClient.post('/campaigns/top-up', body, {
    headers: {
      'Idempotency-Key': idempotencyKey || createIdempotencyKey(),
    },
  });
  return response.data;
}

export async function updateCampaignStatusApi(campaignId, status) {
  const response = await apiClient.patch(`/campaigns/${campaignId}/status`, { status });
  return response.data;
}

export async function fetchVideoPlaybackTokenApi(campaignId) {
  const response = await apiClient.post(`/campaigns/${campaignId}/token`);
  return response.data;
}

export async function confirmCampaignDepositApi({ tx_ref, gateway = 'chapa' }) {
  const response = await apiClient.post(`/campaigns/webhooks/deposit/${gateway}`, {
    tx_ref,
    status: 'success',
  });
  return response.data;
}

export async function verifyCampaignDepositApi(reference) {
  const response = await apiClient.post(`/campaigns/deposits/${encodeURIComponent(reference)}/verify`);
  return response.data;
}
