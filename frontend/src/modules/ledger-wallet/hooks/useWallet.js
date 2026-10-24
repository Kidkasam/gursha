import { useState, useEffect } from 'react';
import { fetchWalletOverviewApi } from '../api/walletApi';

export function useWallet() {
  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState([]);

  useEffect(() => {
    fetchWalletOverviewApi()
      .then((data) => {
        setBalance(data.available_balance || 0);
        setTransactions(data.transactions || []);
      })
      .catch(() => {});
  }, []);

  return { balance, transactions };
}
