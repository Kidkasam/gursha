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
  layout = 'compact',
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
        console.error('Session initiation failed:', err);
      });
    }
  }, [campaignId, startSession]);

  const handleQuizSubmit = useCallback(
    async (selectedOption) => {
      try {
        await pendingTelemetryRef.current.catch(() => {});
        await completeSession({
          sessionId: session?.id || session?.session_id,
          questionId: session?.question?.id || 1,
          selectedOption,
        });

        setIsQuizActive(false);
        onRewardClaimed?.();
        showToast(
          lang === 'am' ? 'የትኩረት ማረጋገጫ አልፏል! ሽልማትዎ ተከፍቷል።' : 'Attention check passed! Reward unlocked.',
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
    [session, completeSession, showToast, onRewardClaimed, lang]
  );

  const handleVideoCompleted = useCallback(() => {
    if (session?.question) {
      setIsQuizActive(true);
      showToast(
        lang === 'am'
          ? 'ቪዲዮው አልቋል! ብርዎን ለመቀበል የ15 ሰከንድ ጥያቄውን ይመልሱ።'
          : 'Stream finished! Complete the 15s recall check to claim ETB.',
        'info'
      );
    } else {
      showToast(
        lang === 'am' ? 'ትኩረት ተረጋግጧል! ሽልማት በመውሰድ ላይ...' : 'Attention verified! Claiming reward...',
        'success'
      );
      handleQuizSubmit('Yes, I watched it attentively');
    }
  }, [session, handleQuizSubmit, showToast, lang]);

  const handleQuizExpired = useCallback(() => {
    clearCachedSession(campaignId);
    setIsQuizActive(false);
    setVerificationFailed(true);
    setFailReason(t('quest.timeExpiredAlert'));
    showToast(
      lang === 'am' ? 'ጊዜው አልቋል! የትኩረት ማረጋገጫ አልተሳካም።' : 'Time expired! Attention check failed.',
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
      showToast(
        lang === 'am' ? 'ለአስተያየትዎ እናመሰግናለን! ሽልማትዎ ተከፍቷል።' : 'Thank you for your feedback! Reward unlocked.',
        'success'
      );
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
  const displayTitle =
    session?.campaign_title ||
    campaignPreview?.title ||
    (lang === 'am' ? 'የትኩረት ማረጋገጫ ተልዕኮ' : 'Attention Verification Quest');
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
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
          <div className="space-y-1">
            <button
              type="button"
              onClick={onContinue}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition font-medium"
            >
              {t('quest.backToFeed')}
            </button>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-lg sm:text-2xl font-black text-white tracking-tight">
                {displayTitle}
              </h1>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/25 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                <IconShieldCheck className="w-3 h-3" />
                {t('quest.escrowLocked')}
              </span>
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl bg-[#0d1017] border border-amber-500/25 text-right">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
              {t('feed.questReward')}
            </span>
            <span className="text-base sm:text-lg font-black text-amber-300 font-mono">
              +{formatETB(displayReward)}
            </span>
          </div>
        </div>
      )}

      {/* 3-Step Linear Quest Progress Rail */}
      <div className="p-3 sm:p-3.5 rounded-2xl bg-[#0d1017] border border-white/[0.08]">
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          {steps.map((step) => {
            const isCompleted = currentStep > step.id || (step.id === 3 && shouldShowCelebration);
            const isActive = currentStep === step.id && !shouldShowCelebration && !verificationFailed;
            return (
              <div
                key={step.id}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs transition-all ${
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

      {/* State 1: Video Stream Player (Theater 8/4 layout on full view, clean stack in drawer) */}
      {!isQuizActive && !verified && !verificationFailed && (
        <div className={layout === 'theater' ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start' : 'space-y-4'}>
          <div className={layout === 'theater' ? 'lg:col-span-8' : ''}>
            <AntiScrubPlayer
              videoUrl={session?.stream_url || session?.video_url}
              duration={displayDuration}
              sessionId={session?.id || session?.session_id}
              onCompleted={handleVideoCompleted}
              onTelemetryUpdate={handleTelemetryUpdate}
              onRetry={handleRetry}
            />
          </div>

          <div
            className={`${
              layout === 'theater' ? 'lg:col-span-4' : ''
            } p-4 sm:p-5 bg-[#0d1017] rounded-2xl border border-white/[0.08] space-y-4`}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 text-emerald-400">
                <IconShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs font-black text-white uppercase tracking-wider">
                  {t('quest.telemetryPanelTitle')}
                </h3>
                <p className="text-[11px] text-slate-400">{t('quest.escrowLocked')}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {t('quest.requiredWatchLabel')}
                </span>
                <span className="text-sm font-black text-white font-mono mt-0.5 block">
                  {displayDuration}s
                </span>
              </div>
              <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300/80 block">
                  {t('quest.rewardUnlockLabel')}
                </span>
                <span className="text-sm font-black text-amber-300 font-mono mt-0.5 block">
                  +{formatETB(displayReward)}
                </span>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-slate-300 leading-relaxed border-t border-white/[0.06] pt-3">
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <span>{t('quest.focusRule1')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <span>{t('quest.focusRule2')}</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                  3
                </span>
                <span>{t('quest.focusRule3')}</span>
              </li>
            </ul>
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
