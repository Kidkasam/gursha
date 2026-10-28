import React, { useState } from 'react';
import WalletBalanceCard from '../components/WalletBalanceCard';
import LedgerHistoryTable from '../components/LedgerHistoryTable';
import { useWallet } from '../hooks/useWallet';
import { CashoutModal, usePayoutRequest } from '@/modules/payout-disbursement';
import { useToast } from '@/shared/hooks';
import { formatETB } from '@/shared/utils';

export default function WalletPage() {
  const { balance, transactions, refetch } = useWallet();
  const [isCashoutModalOpen, setIsCashoutModalOpen] = useState(false);
  const { submitCashout } = usePayoutRequest();
  const { showToast } = useToast();

  const handleCashoutSubmit = async (payload) => {
    try {
      await submitCashout(payload, balance);
      showToast(`Withdrawal of ${formatETB(payload.amount)} submitted successfully! Funds locked pending disbursement.`, 'success');
      await refetch();
    } catch (err) {
      showToast(err.message || 'Withdrawal request failed.', 'danger');
      throw err;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-gray-900 tracking-tight">Viewer Financial Ledger</h1>
          <p className="text-sm text-gray-500">
            Immutable double-entry balance and disbursement audit log.
          </p>
        </div>
      </div>

      <WalletBalanceCard
        balance={balance}
        threshold={100}
        onOpenCashout={() => setIsCashoutModalOpen(true)}
      />

      <LedgerHistoryTable transactions={transactions} />

      <CashoutModal
        isOpen={isCashoutModalOpen}
        onClose={() => setIsCashoutModalOpen(false)}
        onCashout={handleCashoutSubmit}
        availableBalance={balance}
      />
    </div>
  );
}
