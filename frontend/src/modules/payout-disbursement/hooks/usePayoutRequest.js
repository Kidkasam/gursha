import { useState } from 'react';
import { requestWithdrawalApi } from '../api/payoutApi';

export function usePayoutRequest() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const submitCashout = async (payload) => {
    setSubmitting(true);
    setError(null);
    try {
      return await requestWithdrawalApi(payload);
    } catch (err) {
      setError(err.message || 'Withdrawal request failed');
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  return { submitCashout, submitting, error };
}
