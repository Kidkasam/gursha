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
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    per_page: 15,
    total: 0,
    from: null,
    to: null,
  });
  const [loading, setLoading] = useState(true);

  const refetch = useCallback((targetPage = page) => {
    const requestedPage = Math.max(1, Number(targetPage) || 1);
    setLoading(true);
    return fetchWalletOverviewApi(requestedPage)
      .then((data) => {
        const rawBalance = data?.balance?.available_balance ?? data?.available_balance ?? 0;
        const txPayload = data?.transactions;
        const txList = Array.isArray(txPayload)
          ? txPayload
          : (Array.isArray(txPayload?.data) ? txPayload.data : []);

        const meta = txPayload?.meta;
        if (meta && typeof meta === 'object') {
          setPagination({
            current_page: Number(meta.current_page || requestedPage),
            last_page: Number(meta.last_page || 1),
            per_page: Number(meta.per_page || 15),
            total: Number(meta.total ?? txList.length),
            from: meta.from ?? null,
            to: meta.to ?? null,
          });
        } else {
          setPagination({
            current_page: requestedPage,
            last_page: 1,
            per_page: txList.length || 15,
            total: txList.length,
            from: txList.length > 0 ? 1 : null,
            to: txList.length > 0 ? txList.length : null,
          });
        }

        setBalance(Number(rawBalance) || 0);
        setTransactions(txList);
      })
      .catch((err) => {
        console.error('Failed to fetch wallet overview:', err);
      })
      .finally(() => setLoading(false));
  }, [page]);

  const goToPage = useCallback(
    (nextPage) => {
      const safePage = Math.max(1, Math.min(pagination.last_page || 1, Number(nextPage) || 1));
      setPage(safePage);
      return refetch(safePage);
    },
    [pagination.last_page, refetch]
  );

  useEffect(() => {
    refetch(page);
  }, [refetch, page]);

  // Reactive listener for balance updates from quiz completions or withdrawals
  useEffect(() => {
    const handleUpdate = () => {
      refetch(page);
    };

    window.addEventListener('gursha:wallet_updated', handleUpdate);
    return () => {
      window.removeEventListener('gursha:wallet_updated', handleUpdate);
    };
  }, [refetch, page]);

  return { balance, transactions, page, pagination, loading, refetch, goToPage };
}
