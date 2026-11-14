import { useState, useEffect, useCallback } from 'react';
import { fetchWalletOverviewApi } from '../api/walletApi';

export function triggerWalletRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gursha:wallet_updated'));
  }
}

export function useWallet() {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(() => {
    setLoading(true);
    return fetchWalletOverviewApi()
      .then((data) => {
        const rawBalance = data?.balance?.available_balance ?? data?.available_balance ?? 0;
        const txList = Array.isArray(data?.transactions)
          ? data.transactions
          : (Array.isArray(data?.transactions?.data) ? data.transactions.data : []);

        setBalance(Number(rawBalance) || 0);
        setTransactions(txList);
      })
      .catch((err) => {
        console.error('Failed to fetch wallet overview:', err);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  // Reactive listener for balance updates from quiz completions or withdrawals
  useEffect(() => {
    const handleUpdate = () => {
      refetch();
    };

    window.addEventListener('gursha:wallet_updated', handleUpdate);
    return () => {
      window.removeEventListener('gursha:wallet_updated', handleUpdate);
    };
  }, [refetch]);

  return { balance, transactions, loading, refetch };
}
