import React from 'react';
import WalletBalanceCard from '../components/WalletBalanceCard';
import LedgerHistoryTable from '../components/LedgerHistoryTable';
import { useWallet } from '../hooks/useWallet';

export default function WalletPage() {
  const { balance, transactions } = useWallet();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold text-gray-900">Viewer Financial Ledger</h1>
      <WalletBalanceCard balance={balance} />
      <LedgerHistoryTable transactions={transactions} />
    </div>
  );
}
