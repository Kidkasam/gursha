import React, { useState, useEffect, useCallback } from 'react';
import AntiScrubPlayer from './AntiScrubPlayer';
import AttentionQuizCard from './AttentionQuizCard';
import RewardCelebration from './RewardCelebration';
import MarketSurveyStep from './MarketSurveyStep';
import { submitSurveyApi } from '../api/verificationApi';
import { useVerificationSession, clearCachedSession } from '../hooks/useVerificationSession';
import { useToast } from '@/shared/hooks';
import { Button, Spinner, IconCheck, IconShieldCheck } from '@/shared/ui';
import { formatETB } from '@/shared/utils';

/**
 * Layer3-inspired linear 3-step quest execution engine:
 *   Step 1: Watch Stream -> Step 2: 15s Recall Quiz -> Step 3: Survey / Claim ETB
 * Shared cleanly between the Feed Slide-Over Quest Drawer and standalone /watch/:campaignId page.
 */
export default function QuestSessionRunner({
  campaignId,
  campaignPreview = null,
  onContinue,
  onViewWallet,
  onRewardClaimed,
  showBackHeader = true,
}) {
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

  const [isQuizActive, setIsQuizActive] = useState(false);
  const [verificationFailed, setVerificationFailed] = useState(false);
  const [failReason, setFailReason] = useState('');
  const [surveyCompleted, setSurveyCompleted] = useState(false);
  const [submittingSurvey, setSubmittingSurvey] = useState(false);

  // Start playback session on campaignId change
  useEffect(() => {
    setIsQuizActive(false);
    setVerificationFailed(false);
    setFailReason('');
    setSurveyCompleted(false);

    if (campaignId) {
      startSession(Number(campaignId)).catch((err) => {
        console.error('Session initiation failed:', err);
      });
    }
  }, [campaignId, startSession]);

  const handleQuizSubmit = useCallback(
    async (selectedOption) => {
      try {
        await completeSession({
          sessionId: session?.id || session?.session_id,
          questionId: session?.question?.id || 1,
          selectedOption,
        });

        setIsQuizActive(false);
        onRewardClaimed?.();
        showToast('Attention check passed! Reward unlocked.', 'success');
      } catch (err) {
        setIsQuizActive(false);
        setVerificationFailed(true);
        const msg = err?.response?.data?.message || 'Verification failed. Attention check not passed.';
        setFailReason(msg);
        showToast(msg, 'error');
      }
    },
    [session, completeSession, showToast, onRewardClaimed]
  );

  const handleVideoCompleted = useCallback(() => {
    if (session?.question) {
      setIsQuizActive(true);
      showToast('Stream finished! Complete the 15s recall check to claim ETB.', 'info');
    } else {
      showToast('Attention verified! Claiming reward...', 'success');
      handleQuizSubmit('Yes, I watched it attentively');
    }
  }, [session, handleQuizSubmit, showToast]);

  const handleQuizExpired = useCallback(() => {
    clearCachedSession(campaignId);
    setIsQuizActive(false);
    setVerificationFailed(true);
    setFailReason('Time expired! Attention verification requires answering within 15 seconds.');
    showToast('Time expired! Attention check failed.', 'error');
  }, [campaignId, showToast]);

  const handleTelemetryUpdate = useCallback(
    (telemetryData) => {
      sendTelemetry(telemetryData);
    },
    [sendTelemetry]
  );

  const handleRetry = () => {
    setIsQuizActive(false);
    setVerificationFailed(false);
    setFailReason('');
    setSurveyCompleted(false);
    if (campaignId) {
      startSession(Number(campaignId), { force: true }).catch(() => {});
    }
  };

  const handleSurveySubmit = async (selectedAnswer) => {
    if (!session) return;
    setSubmittingSurvey(true);
    try {
      await submitSurveyApi({
        session_id: session?.id || session?.session_id,
        campaign_id: session?.campaign_id || Number(campaignId),
        question:
          session?.survey?.question ||
          `How likely are you to recommend ${session?.campaign_title || 'this brand'}?`,
        selected_answer: selectedAnswer,
      });
      showToast('Thank you for your feedback! Reward unlocked.', 'success');
      setSurveyCompleted(true);
    } catch (err) {
      console.warn('Survey submission warning:', err);
      setSurveyCompleted(true);
    } finally {
      setSubmittingSurvey(false);
    }
  };

  const handleSurveySkip = () => {
    setSurveyCompleted(true);
  };

  // Current step index (1 = Watch, 2 = Quiz, 3 = Claim/Done)
  const currentStep = verified ? 3 : isQuizActive ? 2 : 1;
  const displayTitle = session?.campaign_title || campaignPreview?.title || 'Attention Verification Quest';
  const displayReward = session?.reward_per_view ?? campaignPreview?.reward_per_view ?? 2.5;

  const steps = [
    { id: 1, label: 'Watch Stream' },
    { id: 2, label: '15s Recall Quiz' },
    { id: 3, label: 'Claim ETB' },
  ];

  // Loading state with transitions.dev 15-shimmer-text
  if (loading) {
    return (
      <div className="min-h-[42vh] flex flex-col items-center justify-center gap-4 text-center animate-fade-in p-6">
        <Spinner size="lg" />
        <div className="space-y-1">
          <h3 className="text-sm font-black text-white tracking-tight">
            <span className="t-shimmer" data-text="Initiating Quest Session...">
              Initiating Quest Session...
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            Securing escrow verification token for <strong className="text-emerald-400">{displayTitle}</strong>
          </p>
        </div>
      </div>
    );
  }

  // Error on start
  if (error && !session) {
    return (
      <div className="max-w-md mx-auto p-7 bg-[#0e121b] border border-white/[0.08] rounded-3xl text-center space-y-4 shadow-2xl animate-fade-in">
        <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center text-lg font-bold mx-auto border border-red-500/30">
          ✕
        </div>
        <div>
          <h3 className="text-base font-black text-white">Unable to Start Quest</h3>
          <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{error}</p>
        </div>
        <div className="flex gap-2.5 justify-center pt-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={onContinue}
            className="bg-white/[0.05] border-white/[0.08] text-slate-200 hover:bg-white/[0.1]"
          >
            Back to Offers
          </Button>
          <Button
            size="sm"
            onClick={handleRetry}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
          >
            Try Again
          </Button>
        </div>
      </div>
    );
  }

  const shouldShowSurvey = verified && Boolean(session?.survey) && !surveyCompleted;
  const shouldShowCelebration = verified && (!session?.survey || surveyCompleted);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header bar (optional on drawer since drawer has its own top header) */}
      {showBackHeader && (
        <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
          <div>
            <button
              type="button"
              onClick={onContinue}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 mb-1 transition font-medium"
            >
              &larr; Back to Quest Feed
            </button>
            <h1 className="text-lg sm:text-xl font-black text-white tracking-tight">
              {displayTitle}
            </h1>
          </div>

          <div className="text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              Quest Reward
            </span>
            <span className="text-base sm:text-lg font-black text-amber-300 font-mono">
              +{formatETB(displayReward)}
            </span>
          </div>
        </div>
      )}

      {/* Layer3 3-Step Linear Quest Progress Rail */}
      <div className="p-3 sm:p-3.5 rounded-2xl bg-[#0e121b] border border-white/[0.07]">
        <div className="grid grid-cols-3 gap-2">
          {steps.map((step) => {
            const isCompleted = currentStep > step.id || (step.id === 3 && shouldShowCelebration);
            const isActive = currentStep === step.id && !shouldShowCelebration && !verificationFailed;
            return (
              <div
                key={step.id}
                className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs transition-all ${
                  isCompleted
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                    : isActive
                    ? 'bg-white/[0.06] border-emerald-500/50 text-white shadow-[0_0_16px_rgba(16,185,129,0.12)]'
                    : 'bg-[#080a0f]/60 border-white/[0.04] text-slate-500'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                    isCompleted
                      ? 'bg-emerald-500 text-slate-950'
                      : isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50'
                      : 'bg-white/[0.06] text-slate-500'
                  }`}
                >
                  {isCompleted ? <IconCheck className="w-3 h-3 stroke-[3]" /> : step.id}
                </span>
                <span className="font-bold truncate text-[11px]">{step.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* State 1: Video Stream Player */}
      {!isQuizActive && !verified && !verificationFailed && (
        <div className="space-y-4">
          <AntiScrubPlayer
            videoUrl={session?.video_url}
            duration={session?.duration_seconds || campaignPreview?.duration_seconds || 30}
            sessionId={session?.id || session?.session_id}
            onCompleted={handleVideoCompleted}
            onTelemetryUpdate={handleTelemetryUpdate}
          />

          <div className="p-4 bg-[#0e121b] rounded-2xl border border-white/[0.07] flex items-start gap-3 text-xs text-slate-300">
            <div className="w-7 h-7 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 text-emerald-400">
              <IconShieldCheck className="w-4 h-4" />
            </div>
            <div className="leading-relaxed">
              <strong className="text-white">Proof-of-Attention Rules:</strong> Keep this tab focused and do not fast-forward. When the timer finishes, answer the 15-second recall check to unlock{' '}
              <strong className="text-amber-300 font-mono">+{formatETB(displayReward)}</strong>.
            </div>
          </div>
        </div>
      )}

      {/* State 2: Inline 15-Second Recall Quiz (Zero Modal Nesting) */}
      {isQuizActive && !verified && !verificationFailed && (
        <div className="p-5 sm:p-6 bg-[#0e121b] border border-emerald-500/30 rounded-3xl shadow-2xl animate-scale-in">
          <AttentionQuizCard
            isActive={isQuizActive}
            question={session?.question}
            onSubmit={handleQuizSubmit}
            onExpired={handleQuizExpired}
            submitting={verifying}
          />
        </div>
      )}

      {/* Error State: Verification Failed */}
      {verificationFailed && (
        <div className="max-w-md mx-auto p-8 bg-[#0e121b] border border-red-500/30 rounded-3xl text-center space-y-4 shadow-2xl animate-fade-in">
          <div className="w-12 h-12 rounded-2xl bg-red-500/15 text-red-400 flex items-center justify-center text-xl font-bold mx-auto border border-red-500/30">
            ✕
          </div>
          <div>
            <h3 className="text-base font-black text-white">Verification Unsuccessful</h3>
            <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
              {failReason || 'The attention check failed. Advertisers require continuous viewing without scrubbing.'}
            </p>
          </div>
          <div className="flex gap-2.5 justify-center pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onContinue}
              className="bg-white/[0.05] border-white/[0.08] text-slate-200 hover:bg-white/[0.1]"
            >
              Return to Feed
            </Button>
            <Button
              size="sm"
              onClick={handleRetry}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black"
            >
              Watch Again & Retry
            </Button>
          </div>
        </div>
      )}

      {/* State 3a: Optional Market Survey Step */}
      {shouldShowSurvey && (
        <MarketSurveyStep
          survey={session?.survey}
          campaignTitle={session?.campaign_title}
          onSubmit={handleSurveySubmit}
          onSkip={handleSurveySkip}
          submitting={submittingSurvey}
        />
      )}

      {/* State 3b: Reward Celebration */}
      {shouldShowCelebration && (
        <RewardCelebration
          amount={rewardData?.reward_amount || displayReward}
          sessionId={session?.id || session?.session_id}
          onContinue={onContinue}
          onViewWallet={onViewWallet}
        />
      )}
    </div>
  );
}
