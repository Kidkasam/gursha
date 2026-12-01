import { useState, useEffect, useCallback } from 'react';
import {
  fetchCampaignFeedApi,
  fetchManagedCampaignsApi,
  updateCampaignStatusApi,
} from '../api/campaignApi';

export function useCampaignFeed() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchCampaignFeedApi();
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
        ? response.data
        : [];
      setCampaigns(list);
    } catch (err) {
      console.error('Failed to fetch campaign feed:', err);
      setError(err?.response?.data?.message || 'Unable to load active campaigns');
      setCampaigns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchFeed();
  }, [fetchFeed]);

  return { campaigns, loading, error, refetch: fetchFeed };
}

export function useManagedCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const fetchManaged = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchManagedCampaignsApi();
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.data)
        ? response.data
        : [];
      setCampaigns(list);
    } catch (err) {
      console.error('Failed to load managed campaigns:', err);
      setError(err?.response?.data?.message || 'Unable to load managed campaigns');
      setCampaigns([]);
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

  useEffect(() => {
    fetchManaged();
  }, [fetchManaged]);

  return { campaigns, loading, error, updatingId, refetch: fetchManaged, toggleStatus };
}
