import React, { useState } from 'react';
import WalletBalanceCard from '../components/WalletBalanceCard';
import LedgerHistoryTable from '../components/LedgerHistoryTable';
import { useWallet } from '../hooks/useWallet';
import { CashoutModal, usePayoutRequest } from '@/modules/payout-disbursement';
import { useToast } from '@/shared/hooks';
import { formatETB } from '@/shared/utils';
import { Button, IconShieldCheck, IconSparkles } from '@/shared/ui';

export default function WalletPage() {
  const { balance, transactions, loading, refetch } = useWallet();
  const [isCashoutModalOpen, setIsCashoutModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState('telebirr');
  const { submitCashout } = usePayoutRequest();
  const { showToast } = useToast();

  const numBalance = Number(balance) || 0;
  const isEligible = numBalance >= 100;

  const handleOpenProviderCashout = (provider) => {
    setSelectedProvider(provider);
    setIsCashoutModalOpen(true);
  };

  const handleCashoutSubmit = async (payload) => {
    try {
      await submitCashout({ ...payload, provider: selectedProvider }, balance);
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
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              Personal Ledger
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-950 text-emerald-400 border border-emerald-500/30">
              Double-Entry Protected
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Viewer Financial Ledger & Cashout Shop
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Immutable audit record of verified attention rewards, escrow credits, and direct external disbursements.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={refetch}
            disabled={loading}
            loading={loading}
            className="bg-slate-900 border-slate-800 text-slate-300 hover:text-white"
          >
            ↻ Refresh Balance
          </Button>
        </div>
      </div>

      {/* Main Balance Progress Card */}
      <WalletBalanceCard
        balance={balance}
        threshold={100}
        onOpenCashout={() => handleOpenProviderCashout('telebirr')}
      />

      {/* ========================================================
          FREECASH-STYLE CASHOUT SHOP (Branded Payment Cards)
          ======================================================== */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2">
            <span>⚡ Cashout Shop</span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/30">
              Select Payout Method
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Instant withdrawal straight to your Ethiopian domestic phone number once you reach 100 ETB.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* Telebirr Card */}
          <div
            onClick={() => handleOpenProviderCashout('telebirr')}
            className="rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-6 space-y-4 hover:border-amber-500/50 hover:shadow-xl hover:shadow-amber-950/30 transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-2xl flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform">
                  📱
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Popular
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-white font-amharic flex items-center gap-1.5">
                  <span>ቴሌብር Telebirr</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Direct mobile money transfer to your 09... or 07... account.
                </p>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-400">
                <span className="text-amber-400">⚡ Instant Settlement</span>
                <span>&bull;</span>
                <span>0% Fee</span>
              </div>
            </div>

            <button
              type="button"
              className={`w-full py-2.5 px-3 rounded-xl font-black text-xs transition-all ${
                isEligible
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-950/40'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-750'
              }`}
            >
              {isEligible ? 'Cash Out to Telebirr →' : 'Min. 100 ETB Required'}
            </button>
          </div>

          {/* CBE Birr Card */}
          <div
            onClick={() => handleOpenProviderCashout('cbe_birr')}
            className="rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-6 space-y-4 hover:border-purple-500/50 hover:shadow-xl hover:shadow-purple-950/30 transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-purple-500/10 border border-purple-500/20 text-2xl flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
                  🏦
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                  Bank Verified
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-white font-amharic flex items-center gap-1.5">
                  <span>CBE Birr (ንግድ ባንክ)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Commercial Bank of Ethiopia mobile banking account deposit.
                </p>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-400">
                <span className="text-purple-400">Direct Deposit</span>
                <span>&bull;</span>
                <span>0% Fee</span>
              </div>
            </div>

            <button
              type="button"
              className={`w-full py-2.5 px-3 rounded-xl font-black text-xs transition-all ${
                isEligible
                  ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-md shadow-purple-950/40'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-750'
              }`}
            >
              {isEligible ? 'Cash Out to CBE Birr →' : 'Min. 100 ETB Required'}
            </button>
          </div>

          {/* Mobile Airtime Card */}
          <div
            onClick={() => handleOpenProviderCashout('airtime')}
            className="rounded-3xl border border-slate-800 bg-gradient-to-b from-slate-900 to-slate-950 p-6 space-y-4 hover:border-emerald-500/50 hover:shadow-xl hover:shadow-emerald-950/30 transition-all cursor-pointer group flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-2xl flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform">
                  ⚡
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Instant Recharge
                </span>
              </div>

              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                  <span>Ethio Telecom Airtime</span>
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Recharge your mobile balance directly with verified attention earnings.
                </p>
              </div>

              <div className="flex items-center gap-2 text-[10px] font-semibold text-slate-400">
                <span className="text-emerald-400">Zero Transaction Fee</span>
                <span>&bull;</span>
                <span>Instant</span>
              </div>
            </div>

            <button
              type="button"
              className={`w-full py-2.5 px-3 rounded-xl font-black text-xs transition-all ${
                isEligible
                  ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-md shadow-emerald-950/40'
                  : 'bg-slate-800 text-slate-400 hover:bg-slate-750'
              }`}
            >
              {isEligible ? 'Redeem Airtime →' : 'Min. 100 ETB Required'}
            </button>
          </div>
        </div>
      </div>

      {/* Ledger History Audit Table */}
      <LedgerHistoryTable transactions={transactions} />

      {/* Cashout Modal */}
      <CashoutModal
        isOpen={isCashoutModalOpen}
        onClose={() => setIsCashoutModalOpen(false)}
        onCashout={handleCashoutSubmit}
        availableBalance={balance}
      />
    </div>
  );
}
