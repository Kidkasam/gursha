import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import CampaignFeedList from '../components/CampaignFeedList';
import CampaignCreateModal from '../components/CampaignCreateModal';
import { useCampaignFeed } from '../hooks/useCampaignFeed';
import { createCampaignApi, fetchVideoPlaybackTokenApi } from '../api/campaignApi';
import { useAuth } from '@/modules/auth-identity';
import { useToast } from '@/shared/hooks';
import { Button, Modal } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

export default function FeedPage() {
  const navigate = useNavigate();
  const { campaigns, loading, error, refetch } = useCampaignFeed();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);

  // Optional playback token preview modal
  const [activeSession, setActiveSession] = useState(null);
  const [tokenLoading, setTokenLoading] = useState(false);

  const isAdvertiser = user?.role === 'advertiser' || user?.role === 'admin';

  const handleCreateCampaign = async (payload) => {
    setCreateLoading(true);
    try {
      await createCampaignApi(payload);
      showToast('Campaign launched successfully!', 'success');
      setIsCreateModalOpen(false);
      refetch();
    } catch (err) {
      console.error('Failed to create campaign:', err);
      showToast(err?.response?.data?.message || 'Failed to create campaign.', 'error');
    } finally {
      setCreateLoading(false);
    }
  };

  // Direct 1-click navigation into playback session
  const handleWatchCampaign = (campaign) => {
    navigate(`/watch/${campaign.id}`);
  };

  // Optional token preview for inspection
  const handlePreviewToken = async (campaign) => {
    setTokenLoading(true);
    try {
      const res = await fetchVideoPlaybackTokenApi(campaign.id);
      const tokenData = res?.data || res;
      setActiveSession({
        campaign,
        token: tokenData.token,
        videoUrl: tokenData.video_url || campaign.video_url,
      });
      showToast('Signed video token generated!', 'success');
    } catch (err) {
      console.error('Failed to get playback token:', err);
      showToast(err?.response?.data?.message || 'Failed to authorize video playback.', 'error');
    } finally {
      setTokenLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sponsored Ad Campaigns</h1>
          <p className="text-sm text-gray-500">
            Watch verified video ads, answer anti-cheat questions, and earn instant ETB rewards.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={refetch} disabled={loading} loading={loading}>
            Refresh Feed
          </Button>

          {isAdvertiser && (
            <Button onClick={() => setIsCreateModalOpen(true)}>
              + Create Campaign
            </Button>
          )}
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="p-4 bg-red-50 text-red-700 rounded-xl text-sm border border-red-200 flex justify-between items-center">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={refetch}>
            Try Again
          </Button>
        </div>
      )}

      {/* Feed list */}
      <CampaignFeedList
        campaigns={campaigns}
        loading={loading}
        onSelectCampaign={handleWatchCampaign}
      />

      {/* Create campaign modal for advertisers */}
      <CampaignCreateModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onCreate={handleCreateCampaign}
        loading={createLoading}
      />

      {/* Playback authorization preview modal */}
      {activeSession && (
        <Modal
          isOpen={true}
          onClose={() => setActiveSession(null)}
          title={`Watch: ${activeSession.campaign.title}`}
        >
          <div className="space-y-4">
            <div className="p-4 bg-emerald-50 rounded-xl text-xs text-emerald-900 space-y-2 border border-emerald-200">
              <div className="font-bold text-sm text-emerald-950 flex items-center gap-1.5">
                <span>🛡️</span> Security Playback Token Authorized
              </div>
              <div className="font-mono break-all text-[11px] text-gray-800 bg-white p-2.5 rounded-lg border border-emerald-200 shadow-inner">
                Token: <span className="text-emerald-700 font-bold">{activeSession.token}</span>
              </div>
              <div className="text-emerald-900 font-medium">
                Reward on completion:{' '}
                <strong className="text-emerald-950 text-sm font-bold">
                  {formatETB(activeSession.campaign.reward_per_view || 2.5)}
                </strong>
              </div>
            </div>

            <div className="aspect-video bg-gray-900 rounded-xl overflow-hidden flex items-center justify-center text-white text-center p-6 border border-gray-800">
              <div className="space-y-2">
                <div className="text-4xl mb-1">▶️</div>
                <p className="text-base font-bold text-white">Stream Ready to Play</p>
                <p className="text-xs text-gray-300 max-w-xs mx-auto leading-relaxed">
                  The anti-scrub player will stream this video and verify your attention for 30s before unlocking the reward quiz.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t">
              <Button variant="secondary" onClick={() => setActiveSession(null)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  const campId = activeSession.campaign.id;
                  setActiveSession(null);
                  navigate(`/watch/${campId}`);
                }}
              >
                Launch Stream →
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

