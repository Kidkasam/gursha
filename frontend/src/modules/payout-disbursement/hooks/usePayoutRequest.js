import { useState, useCallback } from 'react';
import { requestWithdrawalApi } from '../api/payoutApi';
import { MIN_CASHOUT_ETB, PayoutMethod } from '../types';

export function usePayoutRequest() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});

  const validate = useCallback((payload, currentBalance = null) => {
    const errors = {};
    const amount = Number(payload.amount);
    const account = (payload.account_number || payload.account || '').trim();
    const method = payload.method;

    if (!amount || isNaN(amount)) {
      errors.amount = 'Please enter a valid withdrawal amount.';
    } else if (amount < MIN_CASHOUT_ETB) {
      errors.amount = `Minimum withdrawal amount is ${MIN_CASHOUT_ETB} ETB.`;
    } else if (currentBalance !== null && amount > currentBalance) {
      errors.amount = `Amount exceeds your available balance (${currentBalance.toFixed(2)} ETB).`;
    }

    if (!method || !Object.values(PayoutMethod).includes(method)) {
      errors.method = 'Please select a valid payout method.';
    }

    if (!account) {
      errors.account_number = 'Account or phone number is required.';
    } else if (method === PayoutMethod.TELEBIRR || method === PayoutMethod.AIRTIME) {
      // Validate Ethiopian mobile number pattern (09XXXXXXXX, +2519XXXXXXXX, or 9XXXXXXXX)
      const phoneRegex = /^(\+2519|09|9)\d{8}$/;
      if (!phoneRegex.test(account.replace(/[\s-]/g, ''))) {
        errors.account_number = 'Please enter a valid Ethiopian mobile number (e.g. 0911223344).';
      }
    } else if (method === PayoutMethod.CBE_BIRR) {
      if (account.length < 8) {
        errors.account_number = 'Please enter a valid CBE account or mobile number.';
      }
    }

    return errors;
  }, []);

  const submitCashout = async (payload, currentBalance = null) => {
    setError(null);
    const errors = validate(payload, currentBalance);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const firstError = Object.values(errors)[0];
      setError(firstError);
      throw new Error(firstError);
    }

    setFieldErrors({});
    setSubmitting(true);
    try {
      const sanitizedAccountNumber = (payload.account_number || payload.account || '').trim().replace(/[\s-]/g, '');
      const response = await requestWithdrawalApi({
        amount: Number(payload.amount),
        method: payload.method,
        account_number: sanitizedAccountNumber,
      });
      return response;
    } catch (err) {
      const backendMessage =
        err.response?.data?.message || err.message || 'Withdrawal request failed. Please try again.';
      setError(backendMessage);
      throw new Error(backendMessage);
    } finally {
      setSubmitting(false);
    }
  };

  const resetError = useCallback(() => {
    setError(null);
    setFieldErrors({});
  }, []);

  return {
    submitCashout,
    submitting,
    error,
    fieldErrors,
    resetError,
    validate,
  };
}
