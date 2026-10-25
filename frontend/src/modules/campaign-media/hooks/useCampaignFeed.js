import { useState, useEffect, useCallback } from 'react';
import { fetchCampaignFeedApi } from '../api/campaignApi';

export function useCampaignFeed() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetchCampaignFeedApi();
      // Handle Laravel response wrapper: { message, count, data: [...] }
      const list = Array.isArray(response) 
        ? response 
        : (Array.isArray(response?.data) ? response.data : []);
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
