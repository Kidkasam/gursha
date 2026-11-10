import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AntiScrubPlayer from '../components/AntiScrubPlayer';
import TimedQuizModal from '../components/TimedQuizModal';
import RewardCelebration from '../components/RewardCelebration';
import MarketSurveyStep from '../components/MarketSurveyStep';
import { submitSurveyApi } from '../api/verificationApi';
import { useVerificationSession } from '../hooks/useVerificationSession';
import { useToast } from '@/shared/hooks';
import { Button, Spinner } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

export default function PlaybackSessionPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const {
    session,
    loading,
    verifying,
    error,
    verified,
    rewardData,
    startSession,
    sendTelemetry,
    completeSession,
  } = useVerificationSession();

  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [verificationFailed, setVerificationFailed] = useState(false);
  const [failReason, setFailReason] = useState('');
  const [surveyCompleted, setSurveyCompleted] = useState(false);
  const [submittingSurvey, setSubmittingSurvey] = useState(false);

  // Start playback session on mount
  useEffect(() => {
    if (campaignId) {
      startSession(Number(campaignId)).catch((err) => {
        console.error('Session initiation failed:', err);
      });
    }
  }, [campaignId, startSession]);

  // User submitted answer
  const handleQuizSubmit = useCallback(async (selectedOption) => {
    try {
      await completeSession({
        sessionId: session?.id || session?.session_id,
        questionId: session?.question?.id || 1,
        selectedOption,
      });

      setIsQuizOpen(false);
      showToast('🎉 Attention check passed! Reward unlocked.', 'success');
    } catch (err) {
      setIsQuizOpen(false);
      setVerificationFailed(true);
      const msg = err?.response?.data?.message || 'Verification failed. Attention check not passed.';
      setFailReason(msg);
      showToast(msg, 'error');
    }
  }, [session, completeSession, showToast]);

  // Video finished playing -> Trigger 15-second anti-cheat quiz
  const handleVideoCompleted = useCallback(() => {
    if (session?.question) {
      setIsQuizOpen(true);
      showToast('Video complete! Answer the anti-cheat question to claim reward.', 'info');
    } else {
      // Fallback if no question associated
      showToast('Attention verified! Claiming reward...', 'success');
      handleQuizSubmit('Yes, I watched it attentively');
    }
  }, [session, handleQuizSubmit, showToast]);

  // Quiz timed out (15s elapsed without answer)
  const handleQuizExpired = useCallback(() => {
    setIsQuizOpen(false);
    setVerificationFailed(true);
    setFailReason('Time expired! Attention verification requires answers within 15 seconds.');
    showToast('Time expired! Attention check failed.', 'error');
  }, [showToast]);

  const handleTelemetryUpdate = useCallback((telemetryData) => {
    sendTelemetry(telemetryData);
  }, [sendTelemetry]);

  const handleRetry = () => {
    setVerificationFailed(false);
    setFailReason('');
    setSurveyCompleted(false);
    if (campaignId) {
      startSession(Number(campaignId));
    }
  };

  // Submit survey feedback response
  const handleSurveySubmit = async (selectedAnswer) => {
    if (!session) return;
    setSubmittingSurvey(true);
    try {
      await submitSurveyApi({
        session_id: session?.id || session?.session_id,
        campaign_id: session?.campaign_id || Number(campaignId),
        question: session?.survey?.question || `How likely are you to recommend ${session?.campaign_title || 'this brand'}?`,
        selected_answer: selectedAnswer,
      });
      showToast('🙌 Thank you for your feedback! Here is your reward celebration.', 'success');
      setSurveyCompleted(true);
    } catch (err) {
      console.warn('Survey submission warning:', err);
      // Even if survey network glitch occurs, allow user to view celebration
      setSurveyCompleted(true);
    } finally {
      setSubmittingSurvey(false);
    }
  };

  const handleSurveySkip = () => {
    setSurveyCompleted(true);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 text-center">
        <Spinner size="lg" />
        <div>
          <h3 className="text-lg font-bold text-gray-900">Initiating Secure Ad Stream...</h3>
          <p className="text-xs text-gray-500 mt-1">Generating session tokens and anti-cheat checks</p>
        </div>
      </div>
    );
  }

  // Error on start
  if (error && !session) {
    return (
      <div className="max-w-md mx-auto p-6 bg-red-50 border border-red-200 rounded-2xl text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xl font-bold mx-auto">
          ✕
        </div>
        <div>
          <h3 className="text-base font-bold text-red-900">Unable to Start Session</h3>
          <p className="text-xs text-red-700 mt-1">{error}</p>
        </div>
        <div className="flex gap-2 justify-center">
          <Button variant="secondary" size="sm" onClick={() => navigate('/feed')}>
            Back to Feed
          </Button>
          <Button size="sm" onClick={handleRetry}>
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  // Determine if survey should be shown
  const shouldShowSurvey = verified && Boolean(session?.survey) && !surveyCompleted;
  const shouldShowCelebration = verified && (!session?.survey || surveyCompleted);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header bar */}
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <button
            onClick={() => navigate('/feed')}
            className="text-xs text-gray-500 hover:text-gray-900 flex items-center gap-1 mb-1 transition"
          >
            ← Back to Feed
          </button>
          <h1 className="text-xl font-black text-gray-900 tracking-tight">
            {session?.campaign_title || 'Attention Verification Stream'}
          </h1>
        </div>

        <div className="text-right">
          <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
            Reward Upon Verification
          </span>
          <span className="text-lg font-black text-emerald-600">
            +{formatETB(session?.reward_per_view || 2.5)}
          </span>
        </div>
      </div>

      {/* Main Video Stream Area (before verification) */}
      {!verified && !verificationFailed && (
        <div className="space-y-4">
          <AntiScrubPlayer
            videoUrl={session?.video_url}
            duration={session?.duration_seconds || 30}
            sessionId={session?.id || session?.session_id}
            onCompleted={handleVideoCompleted}
            onTelemetryUpdate={handleTelemetryUpdate}
          />

          <div className="p-4 bg-gray-50 rounded-xl border border-gray-200 flex items-start gap-3 text-xs text-gray-600">
            <span className="text-base">ℹ️</span>
            <div>
              <strong className="text-gray-900">Attention Guidelines:</strong> Watch the entire ad without switching browser tabs or fast-forwarding. Once finished, a quick 15-second verification question will appear to confirm your attention and credit your wallet.
            </div>
          </div>
        </div>
      )}

      {/* Verification Failed View */}
      {verificationFailed && (
        <div className="max-w-lg mx-auto p-8 bg-red-50 border border-red-200 rounded-3xl text-center space-y-5 animate-fade-in">
          <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-2xl font-bold mx-auto shadow-inner">
            ✕
          </div>
          <div>
            <h3 className="text-xl font-bold text-red-950">Verification Unsuccessful</h3>
            <p className="text-xs text-red-700 mt-2 leading-relaxed">
              {failReason || 'The attention check failed. Advertisers require active viewing without fast-forwarding or tab switching.'}
            </p>
          </div>
          <div className="flex gap-3 justify-center pt-2">
            <Button variant="secondary" onClick={() => navigate('/feed')}>
              Return to Feed
            </Button>
            <Button onClick={handleRetry}>
              Watch Again & Retry
            </Button>
          </div>
        </div>
      )}

      {/* Market Research Survey Feedback Step */}
      {shouldShowSurvey && (
        <MarketSurveyStep
          survey={session?.survey}
          campaignTitle={session?.campaign_title}
          onSubmit={handleSurveySubmit}
          onSkip={handleSurveySkip}
          submitting={submittingSurvey}
        />
      )}

      {/* Success / Reward Celebration */}
      {shouldShowCelebration && (
        <RewardCelebration
          amount={rewardData?.reward_amount || session?.reward_per_view || 2.5}
          sessionId={session?.id || session?.session_id}
          onContinue={() => navigate('/feed')}
          onViewWallet={() => navigate('/wallet')}
        />
      )}

      {/* Timed Anti-Cheat Question Modal */}
      <TimedQuizModal
        isOpen={isQuizOpen}
        question={session?.question}
        onSubmit={handleQuizSubmit}
        onExpired={handleQuizExpired}
        submitting={verifying}
      />
    </div>
  );
}
