import { apiClient } from '@/shared/utils';

const inFlightWalletRequests = new Map();

export function fetchWalletOverviewApi(page = 1) {
  const safePage = Math.max(1, Number(page) || 1);
  if (inFlightWalletRequests.has(safePage)) {
    return inFlightWalletRequests.get(safePage);
  }

  const requestPromise = apiClient
    .get('/wallet', {
      params: safePage > 1 ? { page: safePage } : undefined,
    })
    .then((response) => response.data);

  inFlightWalletRequests.set(safePage, requestPromise);
  requestPromise.finally(() => {
    inFlightWalletRequests.delete(safePage);
  }).catch(() => {});

  return requestPromise;
}
