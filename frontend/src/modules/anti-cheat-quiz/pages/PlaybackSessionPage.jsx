import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import QuestSessionRunner from '../components/QuestSessionRunner';

export default function PlaybackSessionPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();

  return (
    <div className="max-w-6xl mx-auto">
      <QuestSessionRunner
        campaignId={campaignId}
        onContinue={() => navigate('/feed')}
        onViewWallet={() => navigate('/wallet')}
        showBackHeader={true}
        layout="theater"
      />
    </div>
  );
}
