import { useState, useEffect, useCallback } from 'react';
import {
  fetchCampaignFeedApi,
  fetchManagedCampaignsApi,
  updateCampaignStatusApi,
  closeCampaignApi,
} from '../api/campaignApi';

export function useCampaignFeed() {
  const [campaigns, setCampaigns] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchFeed = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchCampaignFeedApi(params);
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
        ? response.data
        : [];
      setCampaigns(list);
      setMeta(response?.meta ?? null);
    } catch (err) {
      if (import.meta.env?.DEV) {
        console.error('Failed to fetch campaign feed:', err);
      }
      setError(err?.response?.data?.message || 'Unable to load active campaigns');
      setCampaigns([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  return { campaigns, meta, loading, error, refetch: fetchFeed };
}

export function useManagedCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchManaged = useCallback(async (params = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchManagedCampaignsApi(params);
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
        ? response.data
        : [];
      setCampaigns(list);
      setMeta(response?.meta ?? null);
    } catch (err) {
      if (import.meta.env?.DEV) {
        console.error('Failed to load managed campaigns:', err);
      }
      setError(err?.response?.data?.message || 'Unable to load managed campaigns');
      setCampaigns([]);
      setMeta(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const toggleStatus = useCallback(async (campaignId, nextStatus) => {
    setUpdatingId(campaignId);
    try {
      const response = await updateCampaignStatusApi(campaignId, nextStatus);
      const updated = response?.data || response;
      if (updated?.id) {
        setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      } else {
        await fetchManaged();
      }
      return updated;
    } finally {
      setUpdatingId(null);
    }
  }, [fetchManaged]);

  const closeCampaign = useCallback(async (campaignId, reason) => {
    setUpdatingId(campaignId);
    try {
      const response = await closeCampaignApi(campaignId, reason);
      const updated = response?.data || response;
      if (updated?.id) {
        setCampaigns((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      } else {
        await fetchManaged();
      }
      return response;
    } finally {
      setUpdatingId(null);
    }
  }, [fetchManaged]);

  useEffect(() => {
    fetchManaged();
  }, [fetchManaged]);

  return { campaigns, meta, loading, error, updatingId, refetch: fetchManaged, toggleStatus, closeCampaign };
}
