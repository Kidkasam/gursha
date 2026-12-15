import { useState, useEffect, useCallback, useMemo } from 'react';
import { fetchPayoutQueueApi, approvePayoutApi, rejectPayoutApi } from '../api/payoutApi';
import { WithdrawalStatus } from '../types';

export function usePayoutQueue(initialStatus = WithdrawalStatus.PENDING) {
  const [queue, setQueue] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [actionInProgressId, setActionInProgressId] = useState(null);

  const fetchQueue = useCallback(async (status = statusFilter, options = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchPayoutQueueApi(status, options);
      const list = Array.isArray(response)
        ? response
        : (Array.isArray(response?.data)
            ? response.data
            : (Array.isArray(response?.data?.data) ? response.data.data : []));
      setQueue(list);
      setMeta(response?.meta ?? null);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to fetch payout queue';
      setError(msg);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchQueue(statusFilter);
  }, [fetchQueue, statusFilter]);

  const approveRequest = async (id) => {
    setActionInProgressId(id);
    setError(null);
    try {
      const response = await approvePayoutApi(id);
      // Update locally or refetch
      await fetchQueue(statusFilter);
      return response;
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Disbursement approval failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setActionInProgressId(null);
    }
  };

  const rejectRequest = async (id, reason) => {
    setActionInProgressId(id);
    setError(null);
    try {
      const response = await rejectPayoutApi(id, reason);
      await fetchQueue(statusFilter);
      return response;
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Disbursement rejection failed.';
      setError(msg);
      throw new Error(msg);
    } finally {
      setActionInProgressId(null);
    }
  };

  const metrics = useMemo(() => {
    const qList = Array.isArray(queue) ? queue : [];
    const pendingItems = qList.filter((item) => item.status === WithdrawalStatus.PENDING);
    const completedItems = qList.filter((item) => item.status === WithdrawalStatus.COMPLETED);

    const totalPendingAmount = pendingItems.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);
    const totalCompletedAmount = completedItems.reduce((acc, curr) => acc + Number(curr.amount || 0), 0);

    return {
      pendingCount: pendingItems.length,
      pendingAmount: totalPendingAmount,
      completedCount: completedItems.length,
      completedAmount: totalCompletedAmount,
      totalCount: qList.length,
    };
  }, [queue]);

  return {
    queue,
    meta,
    loading,
    error,
    statusFilter,
    setStatusFilter,
    actionInProgressId,
    fetchQueue,
    approveRequest,
    rejectRequest,
    metrics,
  };
}
