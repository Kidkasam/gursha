import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import QuestSessionRunner from '../components/QuestSessionRunner';

export default function PlaybackSessionPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const theaterRef = useRef(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && theaterRef.current?.requestFullscreen) {
        await theaterRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore browser fullscreen permission denial gracefully
    }
  };

  return (
    <div
      ref={theaterRef}
      className="min-h-screen w-full bg-[#040507] text-zinc-100 flex flex-col px-3 sm:px-6 lg:px-10 py-3 sm:py-5 overflow-y-auto"
    >
      <div className="w-full max-w-[1440px] mx-auto flex-1 flex flex-col justify-center">
        <QuestSessionRunner
          campaignId={campaignId}
          campaignPreview={location.state?.campaignPreview || null}
          onContinue={() => navigate('/feed')}
          onViewWallet={() => navigate('/wallet')}
          showBackHeader={true}
          layout="theater"
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
        />
      </div>
    </div>
  );
}
