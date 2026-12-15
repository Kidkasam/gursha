import { apiClient, createIdempotencyKey } from '@/shared/utils';

/**
 * Submit viewer cashout request
 * @param {{ amount: number|string, method: string, account_number: string, idempotencyKey?: string }} payload
 */
export async function requestWithdrawalApi(payload) {
  const response = await apiClient.post(
    '/payouts/withdraw',
    {
      amount: Number(payload.amount),
      method: payload.method,
      account_number: payload.account_number,
    },
    {
      headers: {
        'Idempotency-Key': payload.idempotencyKey || createIdempotencyKey(),
      },
    }
  );
  return response.data;
}

/**
 * Fetch admin payout queue with optional status filter and pagination params
 * @param {string} [status]
 * @param {{ page?: number, per_page?: number }} [options]
 */
export async function fetchPayoutQueueApi(status, options = {}) {
  const params = {
    ...(status && status !== 'all' ? { status } : {}),
    ...options,
  };
  const response = await apiClient.get('/payouts/admin/queue', { params });
  return response.data;
}

/**
 * Admin approve and disburse withdrawal
 * @param {number|string} id
 */
export async function approvePayoutApi(id) {
  const response = await apiClient.post(
    `/payouts/admin/${id}/approve`,
    {},
    {
      headers: {
        'Idempotency-Key': createIdempotencyKey(),
      },
    }
  );
  return response.data;
}

/**
 * Admin reject withdrawal request with reason and refund ledger
 * @param {number|string} id
 * @param {string} [reason]
 */
export async function rejectPayoutApi(id, reason) {
  const response = await apiClient.post(
    `/payouts/admin/${id}/reject`,
    {
      reason: reason || 'Rejected by administrator.',
    },
    {
      headers: {
        'Idempotency-Key': createIdempotencyKey(),
      },
    }
  );
  return response.data;
}
