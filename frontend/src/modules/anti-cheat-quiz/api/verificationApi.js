import { apiClient, createIdempotencyKey } from '@/shared/utils';

export async function startPlaybackSessionApi(campaignId) {
  const response = await apiClient.post('/sessions/start', { campaign_id: campaignId });
  return response.data;
}

export async function sendTelemetryApi(payload) {
  const response = await apiClient.post('/sessions/telemetry', payload);
  return response.data;
}

export async function submitQuizAndVerifyApi(payload) {
  const response = await apiClient.post('/sessions/verify', payload, {
    headers: {
      'Idempotency-Key': payload?.idempotencyKey || createIdempotencyKey(),
    },
  });
  return response.data;
}

export async function submitSurveyApi(payload) {
  const response = await apiClient.post('/sessions/survey', payload);
  return response.data;
}
