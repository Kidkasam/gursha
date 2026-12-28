import React, { useState, useEffect, useCallback, useRef } from 'react';
import AntiScrubPlayer from './AntiScrubPlayer';
import AttentionQuizCard from './AttentionQuizCard';
import RewardCelebration from './RewardCelebration';
import MarketSurveyStep from './MarketSurveyStep';
import { submitSurveyApi } from '../api/verificationApi';
import { useVerificationSession, clearCachedSession } from '../hooks/useVerificationSession';
import { PhoneVerificationPanel, useAuth } from '@/modules/auth-identity';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import { Button, Spinner, IconCheck, IconShieldCheck, IconMaximize, IconMinimize } from '@/shared/ui';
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
  layout = 'compact',
  isFullscreen = false,
  onToggleFullscreen = null,
}) {
  const { showToast } = useToast();
  const { user } = useAuth();
  const { t, lang } = useTranslation();

  const {
    session,
    loading,
    verifying,
    error,
    errorStatus,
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
  const pendingTelemetryRef = useRef(Promise.resolve());

  // Start playback session on campaignId change
  useEffect(() => {
    setIsQuizActive(false);
    setVerificationFailed(false);
    setFailReason('');
    setSurveyCompleted(false);
    pendingTelemetryRef.current = Promise.resolve();

    if (campaignId) {
      startSession(Number(campaignId)).catch((err) => {
        if (import.meta.env?.DEV) {
          console.error('Session initiation failed:', err);
        }
      });
    }
  }, [campaignId, startSession]);

  const handleQuizSubmit = useCallback(
    async (selectedOption) => {
      const questionId = session?.question?.id;
      if (!questionId) {
        setIsQuizActive(false);
        setVerificationFailed(true);
        const msg = t('quest.missingQuestionErr');
        setFailReason(msg);
        showToast(msg, 'error');
        return;
      }

      try {
        await pendingTelemetryRef.current.catch(() => {});
        await completeSession({
          sessionId: session?.id || session?.session_id,
          questionId,
          selectedOption,
        });

        setIsQuizActive(false);
        onRewardClaimed?.();
        showToast(
          lang === 'am' ? 'ትክክል ነው! ሽልማትዎ ወደ ሂሳብዎ ገብቷል።' : 'Attention check passed! Reward unlocked.',
          'success'
        );
      } catch (err) {
        setIsQuizActive(false);
        setVerificationFailed(true);
        const msg =
          err?.response?.data?.message ||
          (lang === 'am' ? 'ማረጋገጫው አልተሳካም።' : 'Verification failed. Attention check not passed.');
        setFailReason(msg);
        showToast(msg, 'error');
      }
    },
    [session, completeSession, showToast, onRewardClaimed, lang, t]
  );

  const handleVideoCompleted = useCallback(() => {
    if (session?.question?.id) {
      setIsQuizActive(true);
      showToast(
        lang === 'am'
          ? 'ቪዲዮው አልቋል! ብርዎን ለመውሰድ የ15 ሰከንድ ጥያቄውን ይመልሱ።'
          : 'Stream finished! Complete the 15s recall check to claim ETB.',
        'info'
      );
    } else {
      setIsQuizActive(false);
      setVerificationFailed(true);
      const msg = t('quest.missingQuestionErr');
      setFailReason(msg);
      showToast(msg, 'error');
    }
  }, [session, showToast, lang, t]);

  const handleQuizExpired = useCallback(() => {
    clearCachedSession(campaignId);
    setIsQuizActive(false);
    setVerificationFailed(true);
    setFailReason(t('quest.timeExpiredAlert'));
    showToast(
      lang === 'am' ? 'ጊዜው አልቋል! እባክዎ ቪዲዮውን እንደገና ይመልከቱ።' : 'Time expired! Attention check failed.',
      'error'
    );
  }, [campaignId, showToast, t, lang]);

  const handleTelemetryUpdate = useCallback(
    (telemetryData) => {
      const req = Promise.resolve(sendTelemetry(telemetryData)).catch(() => {});
      pendingTelemetryRef.current = req;
      return req;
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

  const handleSurveySubmit = async (selectedAnswer, optedIn = false) => {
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
        opted_in: Boolean(optedIn),
      });
      showToast(
        lang === 'am' ? 'ለአስተያየትዎ እናመሰግናለን! ሽልማትዎ ገብቷል።' : 'Thank you for your feedback! Reward unlocked.',
        'success'
      );
      setSurveyCompleted(true);
    } catch (err) {
      if (import.meta.env?.DEV) {
        console.warn('Survey submission warning:', err);
      }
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
  const displayTitle =
    session?.campaign_title ||
    campaignPreview?.title ||
    (lang === 'am' ? 'የሚታይ ማስታወቂያ' : 'Attention Verification Quest');
  const displayReward = session?.reward_per_view ?? campaignPreview?.reward_per_view ?? 2.5;
  const displayDuration = session?.duration_seconds || campaignPreview?.duration_seconds || 30;

  const steps = [
    { id: 1, label: t('quest.stepWatch') },
    { id: 2, label: t('quest.stepQuiz') },
    { id: 3, label: t('quest.stepClaim') },
  ];

  // Loading state with transitions.dev 15-shimmer-text
  if (loading) {
    return (
      <div className="min-h-[42vh] flex flex-col items-center justify-center gap-4 text-center animate-fade-in p-6">
        <Spinner size="lg" />
        <div className="space-y-1">
          <h3 className="text-sm font-black text-white tracking-tight">
            <span className="t-shimmer" data-text={t('quest.initiating')}>
              {t('quest.initiating')}
            </span>
          </h3>
          <p className="text-xs text-slate-400">
            {t('quest.securingEscrow')} <strong className="text-emerald-400">{displayTitle}</strong>
          </p>
        </div>
      </div>
    );
  }

  // Error on start (including 403 unverified phone recovery)
  if (error && !session) {
    const isPhoneBlocked =
      errorStatus === 403 && String(error).toLowerCase().includes('verify your phone');

    if (isPhoneBlocked) {
      return (
        <div className="max-w-lg mx-auto space-y-4 animate-fade-in">
          <PhoneVerificationPanel
            phone={user?.phone}
            title={t('quest.phoneRequiredTitle')}
            description={t('quest.phoneRequiredDesc')}
            onVerified={() => {
              if (campaignId) {
                startSession(Number(campaignId), { force: true }).catch(() => {});
              }
            }}
          />
          <div className="text-center">
            <Button
              variant="secondary"
              size="sm"
              onClick={onContinue}
              className="bg-[#111113] border-white/[0.08] text-zinc-300 hover:text-white rounded-lg"
            >
              {t('quest.backToFeed')}
            </Button>
          </div>
        </div>
      );
    }

    return (
      <div className="max-w-md mx-auto p-7 bg-[#111113] border border-white/[0.08] rounded-xl text-center space-y-4 shadow-2xl animate-fade-in">
        <div className="w-11 h-11 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center text-base font-bold mx-auto border border-rose-500/30">
          ✕
        </div>
        <div>
          <h3 className="font-display text-base font-bold text-white">{t('quest.unableToStart')}</h3>
          <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">{error}</p>
        </div>
        <div className="flex gap-2.5 justify-center pt-1">
          <Button
            variant="secondary"
            size="sm"
            onClick={onContinue}
            className="bg-[#09090b] border-white/[0.08] text-zinc-200 hover:bg-white/[0.06] rounded-lg"
          >
            {t('quest.backToOffers')}
          </Button>
          <Button
            size="sm"
            onClick={handleRetry}
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg"
          >
            {t('quest.tryAgain')}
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
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onContinue}
              className="px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs text-slate-300 hover:text-white flex items-center gap-1 transition font-semibold shrink-0"
            >
              {t('quest.backToFeed')}
            </button>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <h1 className="text-base sm:text-xl font-black text-white tracking-tight truncate">
                {displayTitle}
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-bold uppercase tracking-wider text-emerald-300 shrink-0">
                <IconShieldCheck className="w-3 h-3" />
                {t('quest.escrowLocked')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-3 py-1.5 rounded-xl bg-[#0d1017] border border-amber-500/25 flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider hidden sm:inline">
                {t('feed.questReward')}
              </span>
              <span className="text-sm sm:text-base font-black text-amber-300 font-mono">
                +{formatETB(displayReward)}
              </span>
            </div>

            {onToggleFullscreen && (
              <button
                type="button"
                onClick={onToggleFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-bold text-white transition"
              >
                {isFullscreen ? (
                  <IconMinimize className="w-3.5 h-3.5" />
                ) : (
                  <IconMaximize className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? t('quest.exitFullscreen') : t('quest.enterFullscreen')}
                </span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3-Step Linear Quest Progress Rail */}
      <div className="p-2.5 sm:p-3 rounded-2xl bg-[#0d1017] border border-white/[0.08]">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {steps.map((step) => {
            const isCompleted = currentStep > step.id || (step.id === 3 && shouldShowCelebration);
            const isActive = currentStep === step.id && !shouldShowCelebration && !verificationFailed;
            return (
              <div
                key={step.id}
                className={`flex items-center gap-2.5 px-3 py-1.5 sm:py-2 rounded-xl border text-xs transition-all ${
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

      {/* State 1: Full-Width Video Cinema Stage */}
      {!isQuizActive && !verified && !verificationFailed && (
        <div className="space-y-3">
          <AntiScrubPlayer
            videoUrl={session?.stream_url || session?.video_url}
            duration={displayDuration}
            sessionId={session?.id || session?.session_id}
            onCompleted={handleVideoCompleted}
            onTelemetryUpdate={handleTelemetryUpdate}
            onRetry={handleRetry}
            fullScreenMode={layout === 'theater'}
            isFullscreen={isFullscreen}
            onToggleFullscreen={onToggleFullscreen}
          />

          {/* Compact Full-Width Protocol Strip Below Theater Frame */}
          <div className="p-3.5 sm:px-5 sm:py-3.5 bg-[#0d1017] rounded-2xl border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 text-emerald-400">
                <IconShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black text-white uppercase tracking-wider">
                  {t('quest.telemetryPanelTitle')}
                </h3>
                <p className="text-[11px] text-slate-400 font-mono">
                  {t('quest.requiredWatchLabel')}: <strong className="text-white">{displayDuration}s</strong> ·{' '}
                  <strong className="text-amber-300">+{formatETB(displayReward)}</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 lg:gap-4 text-[11px] text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <span>{t('quest.focusRule1')}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <span>{t('quest.focusRule2')}</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <span>{t('quest.focusRule3')}</span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* State 2: Inline 15-Second Recall Quiz (Zero Modal Nesting) */}
      {isQuizActive && !verified && !verificationFailed && (
        <div className="max-w-2xl mx-auto p-5 sm:p-6 bg-[#0d1017] border border-emerald-500/30 rounded-2xl shadow-2xl animate-scale-in">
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
        <div className="max-w-md mx-auto p-8 bg-[#111113] border border-rose-500/30 rounded-xl text-center space-y-4 shadow-2xl animate-fade-in">
          <div className="w-11 h-11 rounded-xl bg-rose-500/15 text-rose-400 flex items-center justify-center text-lg font-bold mx-auto border border-rose-500/30">
            ✕
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-white">{t('quest.verificationFailed')}</h3>
            <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
              {failReason}
            </p>
          </div>
          <div className="flex gap-2.5 justify-center pt-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onContinue}
              className="bg-[#09090b] border-white/[0.08] text-zinc-200 hover:bg-white/[0.06] rounded-lg"
            >
              {t('quest.returnToFeed')}
            </Button>
            <Button
              size="sm"
              onClick={handleRetry}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-lg"
            >
              {t('quest.watchAgain')}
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
