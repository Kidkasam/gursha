import React, { useState } from 'react';
import WalletBalanceCard from '../components/WalletBalanceCard';
import LedgerHistoryTable from '../components/LedgerHistoryTable';
import { useWallet } from '../hooks/useWallet';
import { CashoutModal, usePayoutRequest, PayoutMethod } from '@/modules/payout-disbursement';
import { useToast } from '@/shared/hooks';
import { useTranslation } from '@/shared/i18n';
import { formatETB } from '@/shared/utils';
import {
  Button,
  SpotlightCard,
  KpiSparklineCard,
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
  const { balance, transactions, pagination, loading, refetch, goToPage } = useWallet();
  const [isCashoutModalOpen, setIsCashoutModalOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState(PayoutMethod.TELEBIRR);
  const [vaultReplayKey, setVaultReplayKey] = useState(0);
  const { submitCashout } = usePayoutRequest();
  const { showToast } = useToast();
  const { t, lang } = useTranslation();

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
        lang === 'am'
          ? `የ${formatETB(payload.amount)} የገንዘብ ማውጫ ጥያቄ ተልኳል! ለክፍያ ተይዟል።`
          : `Withdrawal of ${formatETB(payload.amount)} submitted! Funds locked pending disbursement.`,
        'success'
      );
      await refetch();
      setVaultReplayKey((prev) => prev + 1);
    } catch (err) {
      showToast(
        err.message || (lang === 'am' ? 'የገንዘብ ማውጣት ጥያቄው አልተሳካም።' : 'Withdrawal request failed.'),
        'error'
      );
      throw err;
    }
  };

  const railStatuses = [
    { name: lang === 'am' ? 'ቴሌብር (Telebirr)' : 'Telebirr Rail', speed: '< 60s', tone: 'text-zinc-200' },
    {
      name: lang === 'am' ? 'ሲቢኢ ብር (CBE Birr)' : 'CBE Birr Rail',
      speed: lang === 'am' ? 'ዝግጁ' : 'Operational',
      tone: 'text-zinc-200',
    },
    {
      name: lang === 'am' ? 'ኢትዮ አየር ሰዓት' : 'Ethio Airtime',
      speed: lang === 'am' ? '0% ክፍያ' : '0% Fee',
      tone: 'text-emerald-400',
    },
  ];

  const providerCards = [
    {
      id: PayoutMethod.TELEBIRR,
      glow: 'amber',
      cardBg: 'bg-[#111113]',
      chipColor: 'border-white/[0.12] bg-white p-1.5',
      emvColor: 'text-zinc-500',
      badge: lang === 'am' ? 'ተመራጭ' : 'Popular',
      logoSrc: '/images/brands/telebirr.svg',
      title: lang === 'am' ? 'ቴሌብር (Telebirr)' : 'ቴሌብር Telebirr',
      mask: '•••• •••• 09XX',
      desc: t('wallet.telebirrDesc'),
      metaLeft: lang === 'am' ? 'ፈጣን ክፍያ' : 'Instant Settlement',
      metaColor: 'text-zinc-300',
      ctaText: lang === 'am' ? 'ወደ ቴሌብር አውጣ →' : 'Cash Out to Telebirr →',
      ctaActive:
        'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold',
    },
    {
      id: PayoutMethod.CBE_BIRR,
      glow: 'amber',
      cardBg: 'bg-[#111113]',
      chipColor: 'border-white/[0.12] bg-white p-1.5',
      emvColor: 'text-zinc-500',
      badge: lang === 'am' ? 'የተረጋገጠ ባንክ' : 'Bank Verified',
      logoSrc: '/images/brands/cbe-birr.svg',
      title: lang === 'am' ? 'ሲቢኢ ብር (ንግድ ባንክ)' : 'CBE Birr (ንግድ ባንክ)',
      mask: '•••• •••• 1000',
      desc: t('wallet.cbeDesc'),
      metaLeft: lang === 'am' ? 'ቀጥተኛ ዝውውር' : 'Direct Deposit',
      metaColor: 'text-zinc-300',
      ctaText: lang === 'am' ? 'ወደ ሲቢኢ ብር አውጣ →' : 'Cash Out to CBE Birr →',
      ctaActive:
        'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold',
    },
    {
      id: PayoutMethod.AIRTIME,
      glow: 'emerald',
      cardBg: 'bg-[#111113]',
      chipColor: 'border-white/[0.12] bg-white px-1.5 py-1',
      emvColor: 'text-zinc-500',
      badge: lang === 'am' ? 'ፈጣን መሙያ' : 'Instant Top-Up',
      logoSrc: '/images/brands/ethio-telecom.png',
      title: lang === 'am' ? 'ኢትዮ ቴሌኮም አየር ሰዓት' : 'Ethio Telecom Airtime',
      mask: '•••• •••• +251',
      desc: t('wallet.airtimeDesc'),
      metaLeft: lang === 'am' ? 'ቀጥታ መስመር መሙያ' : 'Direct Line Top-Up',
      metaColor: 'text-emerald-400',
      ctaText: lang === 'am' ? 'የአየር ሰዓት ውሰድ →' : 'Redeem Airtime →',
      ctaActive:
        'bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-white/[0.08]">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-400 mb-1">
            {t('wallet.eyebrow')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {t('wallet.title')}
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            {t('wallet.subtitle')}
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleRefreshVault}
          disabled={loading}
          loading={loading}
          className="bg-[#111113] border-white/[0.08] text-zinc-300 hover:text-white hover:bg-[#18181b] rounded-lg self-start sm:self-auto"
        >
          <IconRefresh className="w-3.5 h-3.5" />
          <span>{t('wallet.refreshVault')}</span>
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
            <KpiSparklineCard
              label={t('wallet.lifetimeEarned')}
              value={
                <SpinningCounter
                  value={totalEarned || numBalance}
                  decimals={2}
                  suffix={` ${t('common.etb')}`}
                  replayKey={vaultReplayKey}
                />
              }
              deltaText={
                lang === 'am'
                  ? `${creditTxs.length} ተልዕኮ`
                  : `${creditTxs.length} quest${creditTxs.length === 1 ? '' : 's'}`
              }
              subtext={t('common.verified')}
              tone="emerald"
              icon={<IconSparkles className="w-4 h-4" />}
              series={[12, 18, 22, 28, 34, 41, 49, 60]}
            />

            <KpiSparklineCard
              label={t('wallet.totalCashedOut')}
              value={
                <SpinningCounter
                  value={totalWithdrawn}
                  decimals={2}
                  suffix={` ${t('common.etb')}`}
                  replayKey={vaultReplayKey}
                />
              }
              deltaText={lang === 'am' ? '0% ክፍያ' : '0% fee'}
              subtext={t('wallet.settledHome')}
              tone="amber"
              icon={<IconZap className="w-4 h-4" />}
              series={[10, 14, 18, 17, 25, 31, 38, 45]}
            />
          </div>

          {/* Compact Domestic Settlement Rails */}
          <div className="flex-1 rounded-xl bg-[#111113] border border-white/[0.08] p-4 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-zinc-400">
                {t('wallet.domesticRails')}
              </span>
              <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                <IconShieldCheck className="w-3.5 h-3.5" />
                {t('wallet.activeRailsCount')}
              </span>
            </div>

            <div className="space-y-1.5">
              {railStatuses.map((rail) => (
                <div
                  key={rail.name}
                  className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#09090b] border border-white/[0.06] text-xs"
                >
                  <span className="flex items-center gap-2 text-zinc-200 font-medium">
                    <IconShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    {rail.name}
                  </span>
                  <span className={`font-mono text-[11px] font-semibold ${rail.tone}`}>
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
            <h2 className="font-display text-lg font-bold text-white tracking-tight flex items-center gap-2.5">
              <IconZap className="w-4 h-4 text-amber-400" />
              <span>{t('wallet.cashoutShopHeading')}</span>
              <span className="text-[11px] font-mono font-normal text-slate-400 ml-1">
                {t('wallet.selectRailSub')}
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {t('wallet.cashoutShopDesc')}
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
                    <span className={`whitespace-nowrap shrink-0 text-[10px] font-mono uppercase tracking-[0.14em] ${card.metaColor}`}>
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
                    <span>{lang === 'am' ? '0% ክፍያ' : '0% Fee'}</span>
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
                  {isEligible ? card.ctaText : t('wallet.minRequiredBtn')}
                </button>
              </div>
            </TiltCard>
          ))}
        </div>
      </div>

      {/* ========================================================
          3. IMMUTABLE FINANCIAL LEDGER
          ======================================================== */}
      <LedgerHistoryTable
        transactions={transactions}
        pagination={pagination}
        onPageChange={goToPage}
        loading={loading}
      />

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
