import { useState, useCallback } from 'react';
import {
  startPlaybackSessionApi,
  sendTelemetryApi,
  submitQuizAndVerifyApi,
} from '../api/verificationApi';
import { triggerWalletRefresh } from '@/modules/ledger-wallet';

export function useVerificationSession() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(null);
  const [verified, setVerified] = useState(false);
  const [rewardData, setRewardData] = useState(null);

  const startSession = useCallback(async (campaignId) => {
    setLoading(true);
    setError(null);
    setVerified(false);
    setRewardData(null);
    try {
      const res = await startPlaybackSessionApi(campaignId);
      const sessionData = res?.data || res;
      setSession(sessionData);
      return sessionData;
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to start playback session.';
      setError(msg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const sendTelemetry = useCallback(async (payload) => {
    try {
      return await sendTelemetryApi(payload);
    } catch (err) {
      console.warn('Telemetry sync error:', err);
      return null;
    }
  }, []);

  const completeSession = useCallback(async ({ sessionId, questionId, selectedOption }) => {
    setVerifying(true);
    setError(null);
    try {
      const res = await submitQuizAndVerifyApi({
        session_id: sessionId,
        question_id: questionId,
        selected_option: selectedOption,
      });

      const isRewarded = res?.rewarded ?? res?.data?.rewarded ?? false;
      setVerified(isRewarded);
      setRewardData(res?.data || res);
      if (isRewarded) {
        triggerWalletRefresh();
      }
      return res;
    } catch (err) {
      const msg = err?.response?.data?.message || 'Verification failed.';
      setError(msg);
      throw err;
    } finally {
      setVerifying(false);
    }
  }, []);

  return {
    session,
    loading,
    verifying,
    error,
    verified,
    rewardData,
    startSession,
    sendTelemetry,
    completeSession,
    resetSession: () => {
      setSession(null);
      setError(null);
      setVerified(false);
      setRewardData(null);
    },
  };
}
