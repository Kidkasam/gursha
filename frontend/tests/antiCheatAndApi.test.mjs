import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./helpers/jsx-loader.mjs', import.meta.url);

const axios = (await import('axios')).default;
const {
  default: apiClient,
  createIdempotencyKey,
  setAuthToken,
} = await import('@/shared/utils/apiClient.js');
const {
  fetchCampaignFeedApi,
  fetchManagedCampaignsApi,
} = await import('@/modules/campaign-media/api/campaignApi.js');
const { fetchPayoutQueueApi } = await import('@/modules/payout-disbursement/api/payoutApi.js');

test('createIdempotencyKey returns unique non-empty request identifiers', () => {
  const first = createIdempotencyKey();
  const second = createIdempotencyKey();

  assert.equal(typeof first, 'string');
  assert.equal(first.length >= 16, true);
  assert.notEqual(first, second);
});

test('apiClient attaches memory bearer token, locale, and skips CSRF fetch on GET requests', async () => {
  let csrfCalls = 0;
  const originalAxiosGet = axios.get;
  const originalAdapter = apiClient.defaults.adapter;

  axios.get = async (url) => {
    csrfCalls++;
    return { status: 204, data: null, config: { url } };
  };

  setAuthToken('memory-session-token-123');
  apiClient.defaults.adapter = async (config) => ({
    data: { ok: true, url: config.url, params: config.params },
    status: 200,
    statusText: 'OK',
    headers: {},
    config,
    request: {},
  });

  try {
    const res = await apiClient.get('/health');
    assert.equal(res.status, 200);
    assert.equal(csrfCalls, 0);
    assert.equal(res.config.headers.Authorization, 'Bearer memory-session-token-123');
    assert.equal(res.config.headers['Accept-Language'], 'en');
  } finally {
    setAuthToken(null);
    axios.get = originalAxiosGet;
    apiClient.defaults.adapter = originalAdapter;
  }
});

test('campaign and payout API wrappers forward status and pagination parameters cleanly', async () => {
  const captured = [];
  const originalGet = apiClient.get;

  apiClient.get = async (url, config = {}) => {
    captured.push({ url, params: config.params });
    return { data: { data: [], meta: { current_page: 2, per_page: 10, total: 12, last_page: 2 } } };
  };

  try {
    await fetchCampaignFeedApi({ page: 2, per_page: 10 });
    await fetchManagedCampaignsApi({ page: 3, per_page: 25 });
    await fetchPayoutQueueApi('pending', { page: 2, per_page: 20 });
    await fetchPayoutQueueApi('all', { page: 1, per_page: 50 });

    assert.deepEqual(captured, [
      { url: '/campaigns/feed', params: { page: 2, per_page: 10 } },
      { url: '/campaigns/manage', params: { page: 3, per_page: 25 } },
      { url: '/payouts/admin/queue', params: { status: 'pending', page: 2, per_page: 20 } },
      { url: '/payouts/admin/queue', params: { page: 1, per_page: 50 } },
    ]);
  } finally {
    apiClient.get = originalGet;
  }
});
