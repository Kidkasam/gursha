import { useState, useEffect } from 'react';
import { fetchCampaignFeedApi } from '../api/campaignApi';

export function useCampaignFeed() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetchCampaignFeedApi()
      .then((data) => setCampaigns(data || []))
      .catch(() => setCampaigns([]))
      .finally(() => setLoading(false));
  }, []);

  return { campaigns, loading };
}
