import { useState, useEffect, useCallback } from 'react';
import { fetchCampaignAnalyticsApi, fetchAdminOverviewApi } from '../api/analyticsApi';

export function useAnalytics(campaignId) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(Boolean(campaignId));
  const [error, setError] = useState(null);

  const fetchMetrics = useCallback(async (id = campaignId) => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetchCampaignAnalyticsApi(id);
      setMetrics(response.data || response);
    } catch (err) {
      setError(err.message || 'Failed to load campaign analytics.');
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    if (campaignId) {
      fetchMetrics(campaignId);
    }
  }, [campaignId, fetchMetrics]);

  return { metrics, loading, error, refetch: fetchMetrics };
}

export function useAdminOverview() {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchAdminOverviewApi();
      setOverview(response.data || response);
    } catch (err) {
      setError(err.message || 'Failed to load platform overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  return { overview, loading, error, refetch: fetchOverview };
}
