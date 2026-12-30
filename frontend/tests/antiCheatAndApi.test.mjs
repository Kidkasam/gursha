import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./helpers/jsx-loader.mjs', import.meta.url);

const axios = (await import('axios')).default;
const {
  default: apiClient,
  createIdempotencyKey,
  setAuthToken,
  extractApiFieldErrors,
  extractApiErrorMessage,
} = await import('@/shared/utils/apiClient.js');
const {
  fetchCampaignFeedApi,
  fetchManagedCampaignsApi,
  createCampaignApi,
  closeCampaignApi,
  reviewAdminCampaignApi,
  uploadCampaignMediaApi,
} = await import('@/modules/campaign-media/api/campaignApi.js');
const {
  fetchPayoutQueueApi,
  completeManualPayoutApi,
  exportPayoutBatchApi,
  confirmPayoutBatchApi,
} = await import('@/modules/payout-disbursement/api/payoutApi.js');
const {
  sendEmailVerificationApi,
  verifyEmailTokenApi,
  fetchAdminUsersApi,
  updateAdminUserRoleApi,
  updateAdminUserSuspensionApi,
  submitAdvertiserKybApi,
  reviewAdminAdvertiserKybApi,
  fetchAdvertiserKybDocumentBlobApi,
  registerApi,
} = await import('@/modules/auth-identity/api/authApi.js');
const {
  fetchSupportTicketsApi,
  updateSupportTicketApi,
  fetchAuditLogsApi,
  fetchAdminDepositsApi,
  autoVerifyAdminDepositApi,
  approveAdminDepositApi,
  rejectAdminDepositApi,
} = await import('@/shared/api/adminOperationsApi.js');
const { reportClientError } = await import('@/shared/utils/errorReporter.js');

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

test('email verification and admin user/operations API wrappers target expected routes', async () => {
  const calls = [];
  const originalGet = apiClient.get;
  const originalPost = apiClient.post;
  const originalPatch = apiClient.patch;

  apiClient.get = async (url, config = {}) => {
    calls.push({ method: 'get', url, params: config.params });
    return { data: { data: [] } };
  };
  apiClient.post = async (url, body = {}) => {
    calls.push({ method: 'post', url, body });
    return { data: { ok: true } };
  };
  apiClient.patch = async (url, body = {}) => {
    calls.push({ method: 'patch', url, body });
    return { data: { ok: true } };
  };

  try {
    await sendEmailVerificationApi();
    await verifyEmailTokenApi({ uid: 7, email: 'test@gursha.et', token: 'tok' });
    await fetchAdminUsersApi({ role: 'advertiser', page: 2 });
    await updateAdminUserRoleApi(7, { role: 'advertiser', company_name: 'Kacha' });
    await updateAdminUserSuspensionApi(7, { suspended: true, reason: 'Abuse' });
    await fetchSupportTicketsApi({ status: 'open', page: 1 });
    await updateSupportTicketApi(9, { status: 'resolved', admin_notes: 'Handled' });
    await fetchAuditLogsApi({ action: 'USER_SUSPENDED', page: 1 });
    await fetchAdminDepositsApi({ status: 'pending', page: 1 });
    await autoVerifyAdminDepositApi(12, 'Matched via verify.et');
    await approveAdminDepositApi(12, 'Confirmed on CBE');
    await rejectAdminDepositApi(13, 'FT reference invalid');
    await completeManualPayoutApi(21, { gateway_reference: 'TB-991' });
    await exportPayoutBatchApi({ ids: [21, 22] });
    await confirmPayoutBatchApi({ batch_reference: 'BATCH-1', gateway_reference: 'BULK-1' });
    await closeCampaignApi(44, 'Ended early');
    await submitAdvertiserKybApi({ tin: '0041289451' });
    await fetchAdvertiserKybDocumentBlobApi(7);
    await reviewAdminAdvertiserKybApi(7, { action: 'approve' });
    await reviewAdminCampaignApi(44, { action: 'approve' });
    await reportClientError({ error: new Error('Chunk load error'), component: 'ErrorBoundary' });
    await reportClientError({ error: new Error('Chunk load error'), component: 'ErrorBoundary' });

    assert.deepEqual(
      calls.map((c) => `${c.method} ${c.url}`),
      [
        'post /auth/email/verification-notification',
        'post /auth/email/verify',
        'get /auth/admin/users',
        'patch /auth/admin/users/7/role',
        'patch /auth/admin/users/7/suspension',
        'get /admin/support-tickets',
        'patch /admin/support-tickets/9',
        'get /admin/audit-logs',
        'get /campaigns/admin/deposits',
        'post /campaigns/admin/deposits/12/auto-verify',
        'post /campaigns/admin/deposits/12/approve',
        'post /campaigns/admin/deposits/13/reject',
        'post /payouts/admin/21/complete-manual',
        'post /payouts/admin/batch/export',
        'post /payouts/admin/batch/confirm',
        'post /campaigns/44/close',
        'post /auth/advertiser/kyb',
        'get /auth/advertiser/kyb/7/document',
        'patch /auth/admin/users/7/kyb',
        'post /campaigns/44/review',
        'post /monitoring/client-error',
      ]
    );
  } finally {
    apiClient.get = originalGet;
    apiClient.post = originalPost;
    apiClient.patch = originalPatch;
  }
});

test('createCampaignApi sends an Idempotency-Key header automatically', async () => {
  const originalPost = apiClient.post;
  let capturedConfig = null;
  let capturedBody = null;

  apiClient.post = async (_url, body, config) => {
    capturedBody = body;
    capturedConfig = config;
    return { data: { data: { id: 1 } } };
  };

  try {
    await createCampaignApi({ title: 'Idem Ad', budget: 100 });
    assert.equal(typeof capturedConfig?.headers?.['Idempotency-Key'], 'string');
    assert.equal(capturedConfig.headers['Idempotency-Key'].length >= 16, true);
    assert.equal(capturedBody.title, 'Idem Ad');
    assert.equal(capturedBody.idempotencyKey, undefined);
  } finally {
    apiClient.post = originalPost;
  }
});

test('player, quest runner, and telegram panel source satisfy anti-cheat and UX integrity invariants', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const playerSrc = fs.readFileSync(
    path.resolve('src/modules/anti-cheat-quiz/components/AntiScrubPlayer.jsx'),
    'utf8'
  );
  assert.equal(playerSrc.includes('Math.max(0, Math.min(finalSeconds, resolvedDuration))'), true);
  assert.equal(playerSrc.includes('Math.max(finalSeconds, resolvedDuration)'), false);
  assert.equal(playerSrc.includes('wasPlayingBeforeBlurRef'), true);
  assert.equal(playerSrc.includes('accumulatedSecondsRef'), true);

  const runnerSrc = fs.readFileSync(
    path.resolve('src/modules/anti-cheat-quiz/components/QuestSessionRunner.jsx'),
    'utf8'
  );
  assert.equal(runnerSrc.includes('session?.question?.id || 1'), false);
  assert.equal(runnerSrc.includes('Yes, I watched it attentively'), false);
  assert.equal(runnerSrc.includes('opted_in: Boolean(optedIn)'), true);

  const telegramSrc = fs.readFileSync(
    path.resolve('src/modules/auth-identity/components/TelegramVerifyPanel.jsx'),
    'utf8'
  );
  assert.equal(telegramSrc.includes('window.open('), false);

  const createModalSrc = fs.readFileSync(
    path.resolve('src/modules/campaign-media/components/CampaignCreateModal.jsx'),
    'utf8'
  );
  assert.equal(createModalSrc.includes('effectiveDuration'), true);
  assert.equal(createModalSrc.includes('validateCampaignVideoFile'), true);
  assert.equal(createModalSrc.includes("navigate('/profile')"), false);
  assert.equal(createModalSrc.includes("navigate('/settings?tab=security#kyb')"), true);

  const advertiserDashSrc = fs.readFileSync(
    path.resolve('src/modules/analytics-reporting/pages/AdvertiserDashboard.jsx'),
    'utf8'
  );
  assert.equal(advertiserDashSrc.includes('to="/profile"'), false);
  assert.equal(advertiserDashSrc.includes('to="/settings?tab=security#kyb"'), true);

  const profilePageSrc = fs.readFileSync(
    path.resolve('src/modules/auth-identity/pages/ProfileSettingsPage.jsx'),
    'utf8'
  );
  assert.equal(profilePageSrc.includes('window.open('), false);
  assert.equal(profilePageSrc.includes('validateKybDocumentFile'), true);
  assert.equal(profilePageSrc.includes('id="kyb"'), true);

  const appSrc = fs.readFileSync(path.resolve('src/App.jsx'), 'utf8');
  assert.equal(appSrc.includes('path="/profile"'), true);
  assert.equal(appSrc.includes('/settings?tab=security#kyb'), true);
});

test('apiClient strips JSON Content-Type for FormData uploads and extracts Laravel field errors cleanly', async () => {
  const originalAxiosGet = axios.get;
  const originalAdapter = apiClient.defaults.adapter;
  const sentHeaders = [];

  axios.get = async (url) => ({ status: 204, data: null, config: { url } });
  apiClient.defaults.adapter = async (config) => {
    const jsonHeaders = typeof config.headers?.toJSON === 'function' ? config.headers.toJSON() : { ...config.headers };
    sentHeaders.push(jsonHeaders);
    return { data: { data: { ok: true } }, status: 200, statusText: 'OK', headers: {}, config, request: {} };
  };

  try {
    const kybFd = new FormData();
    kybFd.append('tin_number', '0041289451');
    await submitAdvertiserKybApi(kybFd);

    const mediaFile = new Blob(['%mp4'], { type: 'video/mp4' });
    await uploadCampaignMediaApi(mediaFile);

    const regFd = new FormData();
    regFd.append('role', 'advertiser');
    await registerApi(regFd);

    assert.equal(sentHeaders.length, 3);
    for (const hdr of sentHeaders) {
      assert.equal(hdr['Content-Type'], undefined);
      assert.equal(hdr['content-type'], undefined);
    }
  } finally {
    axios.get = originalAxiosGet;
    apiClient.defaults.adapter = originalAdapter;
  }

  const fake422 = {
    response: {
      status: 422,
      data: {
        message: 'Validation failed',
        errors: {
          tin_number: ['Ethiopian TIN must be 10 digits.'],
          business_license: ['License file required.'],
        },
      },
    },
  };
  assert.deepEqual(extractApiFieldErrors(fake422), {
    tin_number: 'Ethiopian TIN must be 10 digits.',
    business_license: 'License file required.',
  });
  assert.equal(extractApiErrorMessage(fake422, 'Fallback'), 'Ethiopian TIN must be 10 digits.');
  assert.equal(extractApiErrorMessage({}, 'Fallback'), 'Fallback');
});

test('useVisibilityDetector counts one blur per tab switch even when blur and visibilitychange both fire', async () => {
  const React = (await import('react')).default;
  const { flushSync } = await import('react-dom');
  const { createRoot } = await import('react-dom/client');
  const { useVisibilityDetector } = await import(
    '@/modules/anti-cheat-quiz/hooks/useVisibilityDetector.js'
  );

  class HTMLIFrameElement {}
  class MockElement {
    constructor(tag, doc) {
      this.tagName = tag.toUpperCase();
      this.nodeType = 1;
      this.ownerDocument = doc;
      this.children = [];
      this.style = {};
      this.parentNode = null;
    }
    get childNodes() {
      return this.children;
    }
    appendChild(c) {
      c.parentNode = this;
      this.children.push(c);
      return c;
    }
    removeChild(c) {
      this.children = this.children.filter((x) => x !== c);
      c.parentNode = null;
      return c;
    }
    setAttribute() {}
    removeAttribute() {}
    addEventListener() {}
    removeEventListener() {}
  }

  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;

  const docListeners = {};
  const winListeners = {};
  const win = {
    HTMLIFrameElement,
    addEventListener(type, fn) {
      (winListeners[type] ||= []).push(fn);
    },
    removeEventListener(type, fn) {
      winListeners[type] = (winListeners[type] || []).filter((x) => x !== fn);
    },
  };
  const doc = {
    nodeType: 9,
    defaultView: win,
    HTMLIFrameElement,
    hidden: false,
    documentElement: null,
    body: null,
    createElement(tag) {
      return new MockElement(tag, doc);
    },
    createElementNS(_ns, tag) {
      return new MockElement(tag, doc);
    },
    addEventListener(type, fn) {
      (docListeners[type] ||= []).push(fn);
    },
    removeEventListener(type, fn) {
      docListeners[type] = (docListeners[type] || []).filter((x) => x !== fn);
    },
  };
  doc.documentElement = new MockElement('html', doc);
  doc.body = new MockElement('body', doc);
  doc.documentElement.appendChild(doc.body);
  const rootEl = doc.createElement('div');
  doc.body.appendChild(rootEl);

  globalThis.document = doc;
  globalThis.window = win;

  let latest = null;
  function Probe() {
    latest = useVisibilityDetector();
    return null;
  }

  const root = createRoot(rootEl);
  const emit = (map, type) => {
    for (const fn of map[type] || []) fn();
  };

  try {
    flushSync(() => root.render(React.createElement(Probe)));
    assert.equal(latest.isTabVisible, true);
    assert.equal(latest.blurCount, 0);

    // 1st tab switch: both window blur and document visibilitychange(hidden) fire
    flushSync(() => {
      emit(winListeners, 'blur');
      doc.hidden = true;
      emit(docListeners, 'visibilitychange');
    });
    assert.equal(latest.isTabVisible, false);
    assert.equal(latest.blurCount, 1);

    // Return to tab
    flushSync(() => {
      doc.hidden = false;
      emit(docListeners, 'visibilitychange');
      emit(winListeners, 'focus');
    });
    assert.equal(latest.isTabVisible, true);
    assert.equal(latest.blurCount, 1);

    // 2nd tab switch (order reversed: visibilitychange then blur)
    flushSync(() => {
      doc.hidden = true;
      emit(docListeners, 'visibilitychange');
      emit(winListeners, 'blur');
    });
    assert.equal(latest.blurCount, 2);

    // Return + leave 3rd time
    flushSync(() => {
      doc.hidden = false;
      emit(docListeners, 'visibilitychange');
      emit(winListeners, 'focus');
    });
    flushSync(() => {
      emit(winListeners, 'blur');
    });
    assert.equal(latest.blurCount, 3);
  } finally {
    flushSync(() => root.unmount());
    await new Promise((resolve) => setTimeout(resolve, 20));
    if (prevDoc === undefined) delete globalThis.document;
    else globalThis.document = prevDoc;
    if (prevWin === undefined) delete globalThis.window;
    else globalThis.window = prevWin;
  }
});
