import React, { useState } from 'react';
import WalletBalanceCard from '../components/WalletBalanceCard';
import LedgerHistoryTable from '../components/LedgerHistoryTable';
import { useWallet } from '../hooks/useWallet';
import { CashoutModal, usePayoutRequest } from '@/modules/payout-disbursement';
import { useToast } from '@/shared/hooks';
import { formatETB } from '@/shared/utils';
import { Button } from '@/shared/ui';

export default function WalletPage() {
  const { balance, transactions, loading, refetch } = useWallet();
  const [isCashoutModalOpen, setIsCashoutModalOpen] = useState(false);
  const { submitCashout } = usePayoutRequest();
  const { showToast } = useToast();

  const handleCashoutSubmit = async (payload) => {
    try {
      await submitCashout(payload, balance);
      showToast(
        `Withdrawal of ${formatETB(payload.amount)} submitted successfully! Funds locked pending disbursement.`,
        'success'
      );
      await refetch();
    } catch (err) {
      showToast(err.message || 'Withdrawal request failed.', 'error');
      throw err;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Personal Ledger
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
              Double-Entry Verified
            </span>
          </div>
          <h1 className="text-2xl font-black text-slate-950 tracking-tight">
            Viewer Financial Ledger
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable audit record of verified attention rewards, escrow credits, and external disbursements.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={refetch}
            disabled={loading}
            loading={loading}
          >
            ↻ Refresh Balance
          </Button>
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
