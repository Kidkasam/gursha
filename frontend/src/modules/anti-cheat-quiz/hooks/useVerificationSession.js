import { useState, useCallback } from 'react';
import {
  startPlaybackSessionApi,
  sendTelemetryApi,
  submitQuizAndVerifyApi,
} from '../api/verificationApi';
import { fetchVideoPlaybackTokenApi } from '@/modules/campaign-media/api/campaignApi';
import { triggerWalletRefresh } from '@/modules/ledger-wallet';

// Module-level deduplication & short-TTL resume cache for active sessions
// Prevents React StrictMode double-mounts or quick drawer re-opens from firing duplicate 409 calls.
const activeSessionCache = new Map();
const SESSION_CACHE_TTL_MS = 100_000;

export function clearCachedSession(campaignId) {
  if (campaignId != null) {
    activeSessionCache.delete(Number(campaignId));
  }
}

export function useVerificationSession() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState(null);
  const [errorStatus, setErrorStatus] = useState(null);
  const [verified, setVerified] = useState(false);
  const [rewardData, setRewardData] = useState(null);

  const startSession = useCallback(async (campaignId, { force = false } = {}) => {
    const key = Number(campaignId);
    setLoading(true);
    setError(null);
    setErrorStatus(null);
    setVerified(false);
    setRewardData(null);

    if (force) {
      activeSessionCache.delete(key);
    }

    try {
      const cached = activeSessionCache.get(key);
      if (cached && Date.now() - cached.createdAt < SESSION_CACHE_TTL_MS) {
        const sessionData = await cached.promise;
        setSession(sessionData);
        return sessionData;
      }

      const promise = startPlaybackSessionApi(key).then(async (res) => {
        const sessionData = res?.data || res;
        // Skip duplicate /token roundtrip whenever /playback/start already resolved direct stream_url
        if (!sessionData?.stream_url) {
          try {
            const tokenRes = await fetchVideoPlaybackTokenApi(key);
            const tokenData = tokenRes?.data || tokenRes;
            if (tokenData?.token) {
              sessionData.playback_token = tokenData.token;
            }
            if (tokenData?.stream_url) {
              sessionData.stream_url = tokenData.stream_url;
            }
            if (tokenData?.video_url && !sessionData.video_url) {
              sessionData.video_url = tokenData.video_url;
            }
          } catch {
            // Graceful fallback to campaign video_url already included in session
          }
        }
        return sessionData;
      });
      activeSessionCache.set(key, { promise, createdAt: Date.now() });

      const sessionData = await promise;
      setSession(sessionData);
      return sessionData;
    } catch (err) {
      activeSessionCache.delete(key);
      const status = err?.response?.status ?? null;
      const msg = err?.response?.data?.message || 'Failed to start playback session.';
      setErrorStatus(status);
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
      if (import.meta.env?.DEV) {
        console.warn('Telemetry sync error:', err);
      }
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
        activeSessionCache.clear();
        triggerWalletRefresh();
      }
      return res;
    } catch (err) {
      activeSessionCache.clear();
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
    errorStatus,
    verified,
    rewardData,
    startSession,
    sendTelemetry,
    completeSession,
    resetSession: () => {
      setSession(null);
      setError(null);
      setErrorStatus(null);
      setVerified(false);
      setRewardData(null);
    },
  };
}
