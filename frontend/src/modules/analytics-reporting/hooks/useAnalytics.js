import { useState, useEffect } from 'react';
import { fetchCampaignAnalyticsApi } from '../api/analyticsApi';

export function useAnalytics(campaignId) {
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    if (!campaignId) return;
    fetchCampaignAnalyticsApi(campaignId)
      .then(setMetrics)
      .catch(() => {});
  }, [campaignId]);

  return { metrics };
}
