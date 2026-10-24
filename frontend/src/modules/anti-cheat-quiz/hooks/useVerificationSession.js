import { useState } from 'react';
import { startPlaybackSessionApi, submitQuizAndVerifyApi } from '../api/verificationApi';

export function useVerificationSession() {
  const [session, setSession] = useState(null);
  const [verified, setVerified] = useState(false);

  const startSession = async (campaignId) => {
    const res = await startPlaybackSessionApi(campaignId);
    setSession(res);
  };

  const completeSession = async (answers) => {
    const res = await submitQuizAndVerifyApi(answers);
    setVerified(res.verified);
    return res;
  };

  return { session, verified, startSession, completeSession };
}
