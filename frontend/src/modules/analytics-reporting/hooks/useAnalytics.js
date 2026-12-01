import { useState, useEffect, useCallback } from 'react';
import { fetchCampaignAnalyticsApi, fetchAdminOverviewApi } from '../api/analyticsApi';

export function useAnalytics(campaignId, days = 30) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(Boolean(campaignId));
  const [error, setError] = useState(null);

  const fetchMetrics = useCallback(
    async (id = campaignId, rangeDays = days) => {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        const response = await fetchCampaignAnalyticsApi(id, rangeDays);
        setMetrics(response.data || response);
      } catch (err) {
        setError(err.message || 'Failed to load campaign analytics.');
      } finally {
        setLoading(false);
      }
    },
    [campaignId, days]
  );

  useEffect(() => {
    if (campaignId) {
      fetchMetrics(campaignId, days);
    }
  }, [campaignId, days, fetchMetrics]);

  return { metrics, loading, error, refetch: fetchMetrics };
}

export function useAdminOverview(days = 30) {
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOverview = useCallback(
    async (rangeDays = days) => {
      setLoading(true);
      setError(null);
      try {
        const response = await fetchAdminOverviewApi(rangeDays);
        setOverview(response.data || response);
      } catch (err) {
        setError(err.message || 'Failed to load platform overview.');
      } finally {
        setLoading(false);
      }
    },
    [days]
  );

  useEffect(() => {
    fetchOverview(days);
  }, [days, fetchOverview]);

  return { overview, loading, error, refetch: fetchOverview };
}
