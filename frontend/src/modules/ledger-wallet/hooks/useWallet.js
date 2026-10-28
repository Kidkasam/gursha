import { useState, useEffect, useCallback } from 'react';
import { fetchWalletOverviewApi } from '../api/walletApi';

export function useWallet() {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const refetch = useCallback(() => {
    setLoading(true);
    return fetchWalletOverviewApi()
      .then((data) => {
        setBalance(data.available_balance || 0);
        setTransactions(data.transactions || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { balance, transactions, loading, refetch };
}
