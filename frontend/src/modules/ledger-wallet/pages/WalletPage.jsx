import React, { useState } from 'react';
import WalletBalanceCard from '../components/WalletBalanceCard';
import LedgerHistoryTable from '../components/LedgerHistoryTable';
import { useWallet } from '../hooks/useWallet';
import { CashoutModal, usePayoutRequest, PayoutMethod } from '@/modules/payout-disbursement';
import { useToast } from '@/shared/hooks';
import { formatETB } from '@/shared/utils';
import {
  Button,
  SpotlightCard,
  SpinningCounter,
  TiltCard,
  IconRefresh,
  IconZap,
  IconEmvChip,
  IconContactless,
  IconShieldCheck,
  IconSparkles,
} from '@/shared/ui';

export default function WalletPage() {
  const { balance, transactions, loading, refetch } = useWallet();
  const [isCashoutModalOpen, setIsCashoutModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(PayoutMethod.TELEBIRR);
  const [vaultReplayKey, setVaultReplayKey] = useState(0);
  const { submitCashout } = usePayoutRequest();
  const { showToast } = useToast();

  const txList = Array.isArray(transactions)
    ? transactions
    : Array.isArray(transactions?.data)
    ? transactions.data
    : [];

  const numBalance = Number(balance) || 0;
  const isEligible = numBalance >= 100;

  const creditTxs = txList.filter(
    (tx) =>
      tx.type?.includes('CREDIT') ||
      tx.type?.includes('credit') ||
      (!tx.type?.includes('DEBIT') && !tx.type?.includes('WITHDRAWAL') && Number(tx.amount) > 0)
  );
  const debitTxs = txList.filter(
    (tx) =>
      (tx.type?.includes('DEBIT') || tx.type?.includes('WITHDRAWAL')) &&
      !tx.type?.includes('REFUND')
  );

  const totalEarned = creditTxs.reduce((sum, tx) => sum + Math.abs(Number(tx.amount) || 0), 0);
  const totalWithdrawn = debitTxs.reduce((sum, tx) => sum + Math.abs(Number(tx.amount) || 0), 0);

  const handleRefreshVault = async () => {
    setVaultReplayKey((prev) => prev + 1);
    await refetch();
  };

  const handleOpenProviderCashout = (provider) => {
    setSelectedProvider(provider);
    setIsCashoutModalOpen(true);
  };

  const handleCashoutSubmit = async (payload) => {
    try {
      await submitCashout({ ...payload, provider: payload.method || selectedProvider }, balance);
      showToast(
        `Withdrawal of ${formatETB(payload.amount)} submitted! Funds locked pending disbursement.`,
        'success'
      );
      await refetch();
      setVaultReplayKey((prev) => prev + 1);
    } catch (err) {
      showToast(err.message || 'Withdrawal request failed.', 'error');
      throw err;
    }
  };

  const railStatuses = [
    { name: 'Telebirr Rail', speed: '< 60s', tone: 'text-amber-300' },
    { name: 'CBE Birr Rail', speed: 'Operational', tone: 'text-purple-300' },
    { name: 'Ethio Airtime', speed: '0% Fee', tone: 'text-emerald-300' },
  ];

  const providerCards = [
    {
      id: PayoutMethod.TELEBIRR,
      glow: 'amber',
      cardBg: 'bg-gradient-to-br from-[#005A9C]/25 via-[#0e121b] to-[#080a0f]',
      chipColor: 'border-[#8CC63F]/40 bg-white p-1.5',
      emvColor: 'text-[#8CC63F]/80',
      badge: 'Popular',
      badgeStyle: 'bg-[#0066B3]/25 text-[#B8EA6C] border-[#8CC63F]/40',
      logoSrc: '/images/brands/telebirr.svg',
      title: 'ቴሌብር Telebirr',
      mask: '•••• •••• 09XX',
      desc: 'Instant mobile wallet disbursement straight to your registered 09... or 07... line.',
      metaLeft: 'Instant Settlement',
      metaColor: 'text-[#B8EA6C]',
      ctaText: 'Cash Out to Telebirr →',
      ctaActive:
        'bg-gradient-to-r from-[#0066B3] to-[#8CC63F] hover:brightness-110 text-white shadow-[0_0_24px_rgba(0,102,179,0.3)]',
    },
    {
      id: PayoutMethod.CBE_BIRR,
      glow: 'purple',
      cardBg: 'bg-gradient-to-br from-[#6D1B7B]/25 via-[#0e121b] to-[#080a0f]',
      chipColor: 'border-[#D4AF37]/45 bg-white p-1.5',
      emvColor: 'text-[#D4AF37]/80',
      badge: 'Bank Verified',
      badgeStyle: 'bg-[#6D1B7B]/25 text-[#F3D878] border-[#D4AF37]/40',
      logoSrc: '/images/brands/cbe-birr.svg',
      title: 'CBE Birr (ንግድ ባንክ)',
      mask: '•••• •••• 1000',
      desc: 'Direct Commercial Bank of Ethiopia mobile banking transfer to your account.',
      metaLeft: 'Direct Deposit',
      metaColor: 'text-[#F3D878]',
      ctaText: 'Cash Out to CBE Birr →',
      ctaActive:
        'bg-gradient-to-r from-[#6D1B7B] to-[#9333EA] hover:brightness-110 text-white shadow-[0_0_24px_rgba(109,27,123,0.35)]',
    },
    {
      id: PayoutMethod.AIRTIME,
      glow: 'emerald',
      cardBg: 'bg-gradient-to-br from-[#16A34A]/20 via-[#0e121b] to-[#080a0f]',
      chipColor: 'border-[#8CC63F]/45 bg-white px-1.5 py-1',
      emvColor: 'text-emerald-300/75',
      badge: 'Instant Top-Up',
      badgeStyle: 'bg-emerald-500/15 text-emerald-200 border-[#8CC63F]/40',
      logoSrc: '/images/brands/ethio-telecom.png',
      title: 'Ethio Telecom Airtime',
      mask: '•••• •••• +251',
      desc: 'Recharge your mobile airtime balance directly with zero processing fees.',
      metaLeft: '0% Transaction Fee',
      metaColor: 'text-emerald-300',
      ctaText: 'Redeem Airtime →',
      ctaActive:
        'bg-gradient-to-r from-[#15803D] to-[#8CC63F] hover:brightness-110 text-slate-950 shadow-[0_0_24px_rgba(22,163,74,0.3)]',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-white/[0.07]">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
              Personal Ledger
            </span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-500/10 text-emerald-300 border border-emerald-500/25">
              Double-Entry Protected
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Ledger &amp; Cashout Shop
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Immutable audit record of verified attention rewards and direct Ethiopian disbursements.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleRefreshVault}
          disabled={loading}
          loading={loading}
          className="bg-[#0e121b] border-white/[0.08] text-slate-300 hover:text-white hover:bg-[#141926] self-start sm:self-auto"
        >
          <IconRefresh className="w-3.5 h-3.5" />
          <span>Refresh Vault</span>
        </Button>
      </div>

      {/* ========================================================
          1. BENTO VAULT HERO GRID (7 / 5 Asymmetric Split)
          ======================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-7">
          <WalletBalanceCard
            balance={balance}
            threshold={100}
            replayKey={vaultReplayKey}
            onOpenCashout={() => handleOpenProviderCashout(PayoutMethod.TELEBIRR)}
          />
        </div>

        {/* Right Bento Telemetry + Settlement Rails Column */}
        <div className="xl:col-span-5 flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3.5">
            <SpotlightCard glowColor="emerald" className="p-4">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Lifetime Earned</span>
                <IconSparkles className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-black text-emerald-400 font-mono tabular-nums">
                <SpinningCounter
                  value={totalEarned || numBalance}
                  decimals={2}
                  suffix=" ETB"
                  replayKey={vaultReplayKey}
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                {creditTxs.length} verified quest{creditTxs.length === 1 ? '' : 's'}
              </p>
            </SpotlightCard>

            <SpotlightCard glowColor="amber" className="p-4">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
                <span>Total Cashed Out</span>
                <IconZap className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="mt-1.5 text-xl sm:text-2xl font-black text-amber-300 font-mono tabular-nums">
                <SpinningCounter
                  value={totalWithdrawn}
                  decimals={2}
                  suffix=" ETB"
                  replayKey={vaultReplayKey}
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">0% platform settlement fee</p>
            </SpotlightCard>
          </div>

          {/* Compact Domestic Settlement Rails Bento */}
          <div className="flex-1 rounded-3xl bg-[#0e121b] border border-white/[0.07] p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Domestic Settlement Rails
              </span>
              <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                <IconShieldCheck className="w-3.5 h-3.5" />
                3 Active
              </span>
            </div>

            <div className="space-y-1.5">
              {railStatuses.map((rail) => (
                <div
                  key={rail.name}
                  className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#080a0f]/80 border border-white/[0.06] text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-200 font-medium">
                    <IconShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {rail.name}
                  </span>
                  <span className={`font-mono text-[11px] font-bold ${rail.tone}`}>
                    {rail.speed}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================
          2. REVOLUT + 3D TILT METALLIC CASHOUT SHOP CARDS
          ======================================================== */}
      <div className="space-y-3.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-white tracking-tight flex items-center gap-2.5">
              <IconZap className="w-4 h-4 text-amber-400" />
              <span>Cashout Shop</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 bg-emerald-500/10 px-2.5 py-0.5 rounded-full border border-emerald-500/25">
                Select Payout Card
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select a 3D disbursement card to cash out straight to your domestic account once you reach 100 ETB.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {providerCards.map((card) => (
            <TiltCard
              key={card.id}
              glowColor={card.glow}
              maxTilt={11}
              onClick={() => handleOpenProviderCashout(card.id)}
              cardClassName={`${card.cardBg} p-5 cursor-pointer group shadow-xl hover:border-white/[0.16] transition-colors`}
            >
              <div className="space-y-3.5 flex flex-col justify-between h-full">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 shrink-0">
                      <div
                        className={`w-11 h-11 rounded-xl border ${card.chipColor} flex items-center justify-center shadow-md group-hover:scale-105 transition-transform overflow-hidden`}
                      >
                        <img
                          src={card.logoSrc}
                          alt={card.title}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className={`flex items-center gap-1 ${card.emvColor}`}>
                        <IconEmvChip className="w-7 h-5" />
                        <IconContactless className="w-4 h-4 opacity-60" />
                      </div>
                    </div>
                    <span
                      className={`whitespace-nowrap shrink-0 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${card.badgeStyle}`}
                    >
                      {card.badge}
                    </span>
                  </div>

                  <div>
                    <p className="font-mono text-[10px] text-slate-500 tracking-widest mb-1">
                      {card.mask}
                    </p>
                    <h3 className="text-base font-black text-white font-amharic">
                      {card.title}
                    </h3>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {card.desc}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-400">
                    <span className={card.metaColor}>{card.metaLeft}</span>
                    <span className="text-white/20">|</span>
                    <span>0% Fee</span>
                  </div>
                </div>

                <button
                  type="button"
                  className={`w-full py-2.5 px-4 rounded-xl font-black text-xs transition-all mt-2 ${
                    isEligible
                      ? card.ctaActive
                      : 'bg-white/[0.05] text-slate-400 border border-white/[0.07] hover:bg-white/[0.08]'
                  }`}
                >
                  {isEligible ? card.ctaText : 'Min. 100 ETB Required'}
                </button>
              </div>
            </TiltCard>
          ))}
        </div>
      </div>

      {/* ========================================================
          3. IMMUTABLE FINANCIAL LEDGER
          ======================================================== */}
      <LedgerHistoryTable transactions={transactions} />

      {/* Cashout Modal with Pre-selected Provider Card */}
      <CashoutModal
        isOpen={isCashoutModalOpen}
        initialMethod={selectedProvider}
        onClose={() => setIsCashoutModalOpen(false)}
        onCashout={handleCashoutSubmit}
        availableBalance={balance}
      />
    </div>
  );
}
