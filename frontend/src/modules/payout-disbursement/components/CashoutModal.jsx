import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  TextInput,
  IconSmartphone,
  IconBank,
  IconZap,
  IconWallet,
  IconCheck,
  IconAlertCircle,
} from '@/shared/ui';
import { useTranslation } from '@/shared/i18n';
import { formatETB } from '@/shared/utils';
import { PayoutMethod, MIN_CASHOUT_ETB } from '../types';
import { triggerWalletRefresh } from '@/modules/ledger-wallet';

export default function CashoutModal({
  isOpen,
  initialMethod = PayoutMethod.TELEBIRR,
  onClose,
  onCashout,
  availableBalance = 0,
}) {
  const { t, lang } = useTranslation();
  const [method, setMethod] = useState(initialMethod);
  const [account, setAccount] = useState('');
  const [amount, setAmount] = useState(String(MIN_CASHOUT_ETB));
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setMethod(initialMethod || PayoutMethod.TELEBIRR);
      setAccount('');
      setAmount(
        availableBalance >= MIN_CASHOUT_ETB
          ? String(Math.floor(availableBalance))
          : String(MIN_CASHOUT_ETB)
      );
      setErrors({});
      setLoading(false);
    }
  }, [isOpen, initialMethod, availableBalance]);

  const canCashout = availableBalance >= MIN_CASHOUT_ETB;

  const validate = () => {
    const errs = {};
    const numAmount = Number(amount);

    if (!numAmount || isNaN(numAmount)) {
      errs.amount = lang === 'am' ? 'እባክዎ ትክክለኛ መጠን ያስገቡ።' : 'Please enter a valid amount.';
    } else if (numAmount < MIN_CASHOUT_ETB) {
      errs.amount =
        lang === 'am'
          ? `ዝቅተኛው የማውጫ መጠን ${MIN_CASHOUT_ETB} ብር ነው።`
          : `Minimum withdrawal is ${MIN_CASHOUT_ETB} ETB.`;
    } else if (numAmount > availableBalance) {
      errs.amount =
        lang === 'am'
          ? `መጠኑ ካለዎት ቀሪ ሂሳብ (${formatETB(availableBalance)}) በላይ ነው።`
          : `Amount exceeds your available balance of ${formatETB(availableBalance)}.`;
    }

    const cleanAccount = account.trim().replace(/[\s-]/g, '');
    if (!cleanAccount) {
      errs.account =
        lang === 'am' ? 'እባክዎ ስልክዎን ወይም የሂሳብ ቁጥርዎን ያስገቡ።' : 'Please enter your phone or account number.';
    } else if (method === PayoutMethod.TELEBIRR || method === PayoutMethod.AIRTIME) {
      if (!/^(\+2519|09|9|\+2517|07|7)\d{8}$/.test(cleanAccount)) {
        errs.account =
          lang === 'am'
            ? 'ትክክለኛ የኢትዮጵያ ስልክ ቁጥር ያስገቡ (ምሳሌ፡ 0911223344)።'
            : 'Enter a valid Ethiopian phone number (e.g. 0911223344).';
      }
    } else if (method === PayoutMethod.CBE_BIRR && cleanAccount.length < 8) {
      errs.account =
        lang === 'am'
          ? 'ትክክለኛ የሲቢኢ ሂሳብ ወይም ስልክ ቁጥር ያስገቡ።'
          : 'Enter a valid CBE account or phone number.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canCashout || loading) return;
    if (!validate()) return;

    setLoading(true);
    try {
      await onCashout({
        method,
        account_number: account.trim(),
        amount: Number(amount),
      });
      triggerWalletRefresh();
      onClose();
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        form:
          err.message ||
          (lang === 'am' ? 'የገንዘብ ማውጣት ጥያቄ አልተሳካም። እባክዎ እንደገና ይሞክሩ።' : 'Withdrawal failed. Please try again.'),
      }));
    } finally {
      setLoading(false);
    }
  };

  const handleQuickAmount = (val) => {
    const target = val === 'max' ? Math.floor(availableBalance) : val;
    setAmount(String(target));
    if (errors.amount) {
      setErrors((prev) => ({ ...prev, amount: undefined }));
    }
  };

  const methodOptions = [
    {
      id: PayoutMethod.TELEBIRR,
      name: lang === 'am' ? 'ቴሌብር' : 'Telebirr',
      subtitle: lang === 'am' ? 'ፈጣን የሞባይል ዋሌት' : 'Instant mobile wallet',
      badge: lang === 'am' ? 'ፈጣን' : 'Instant',
      icon: IconSmartphone,
      activeColor: 'border-emerald-500/60 bg-emerald-500/[0.08] text-white',
      iconColor: 'text-emerald-400',
    },
    {
      id: PayoutMethod.CBE_BIRR,
      name: lang === 'am' ? 'ሲቢኢ ብር' : 'CBE Birr',
      subtitle: lang === 'am' ? 'የኢትዮጵያ ንግድ ባንክ' : 'Commercial Bank',
      badge: t('common.verified'),
      icon: IconBank,
      activeColor: 'border-emerald-500/60 bg-emerald-500/[0.08] text-white',
      iconColor: 'text-zinc-300',
    },
    {
      id: PayoutMethod.AIRTIME,
      name: lang === 'am' ? 'አየር ሰዓት' : 'Airtime',
      subtitle: lang === 'am' ? 'ቀጥታ መሙያ' : 'Direct top-up',
      badge: lang === 'am' ? '0% ክፍያ' : '0% Fee',
      icon: IconZap,
      activeColor: 'border-emerald-500/60 bg-emerald-500/[0.08] text-white',
      iconColor: 'text-emerald-400',
    },
  ];

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={t('wallet.modalTitle')}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        {/* Revolut-style Vault Balance Summary */}
        <div
          className={`p-4 rounded-lg border flex items-center justify-between transition-all ${
            canCashout
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
              : 'bg-zinc-900/80 border-white/[0.1] text-zinc-200'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                canCashout
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-400 border-amber-500/30'
              }`}
            >
              <IconWallet className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {t('profile.stats.availableVault')}
              </p>
              <p className="text-xl font-black font-mono tracking-tight text-white">
                {formatETB(availableBalance)}
              </p>
            </div>
          </div>
          {!canCashout ? (
            <span className="text-[11px] font-mono uppercase tracking-wider text-amber-300 border-l-2 border-amber-400 pl-2">
              {t('wallet.minGateLabel')}
            </span>
          ) : (
            <span className="text-[11px] font-mono uppercase tracking-wider text-emerald-300 border-l-2 border-emerald-400 pl-2">
              {t('wallet.eligible')}
            </span>
          )}
        </div>

        {/* Gateway Selector Cards */}
        <div className="flex flex-col gap-2">
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {t('wallet.disbursementCard')}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {methodOptions.map((opt) => {
              const isSelected = method === opt.id;
              const IconComp = opt.icon;
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => {
                    setMethod(opt.id);
                    if (errors.method) setErrors((prev) => ({ ...prev, method: undefined }));
                  }}
                  className={`p-3 rounded-lg border text-left transition-all relative ${
                    isSelected
                      ? `${opt.activeColor} font-semibold`
                      : 'border-white/[0.07] bg-[#080a0f] hover:bg-[#141926] text-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5">
                      <IconComp className={`w-4 h-4 ${opt.iconColor}`} />
                      <span className="text-xs font-black text-white">{opt.name}</span>
                    </div>
                    {isSelected ? (
                      <span className="w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                        <IconCheck className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    ) : (
                      <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-white/[0.06] text-slate-400">
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-1">{opt.subtitle}</p>
                </button>
              );
            })}
          </div>
          {errors.method && <p className="text-xs text-red-400">{errors.method}</p>}
        </div>

        {/* Account / Phone Number */}
        <div>
          <TextInput
            label={
              method === PayoutMethod.CBE_BIRR
                ? lang === 'am'
                  ? 'የሲቢኢ ሂሳብ / ስልክ ቁጥር'
                  : 'CBE Account / Phone Number'
                : lang === 'am'
                ? 'የኢትዮ ቴሌኮም / ሳፋሪኮም ስልክ ቁጥር'
                : 'Ethio Telecom / Safaricom Number'
            }
            placeholder={method === PayoutMethod.CBE_BIRR ? '1000XXXXXXXX / 09XXXXXXXX' : '0911223344'}
            value={account}
            onChange={(e) => {
              setAccount(e.target.value);
              if (errors.account) setErrors((prev) => ({ ...prev, account: undefined }));
            }}
            error={errors.account}
            disabled={loading}
          />
          <p className="text-[11px] text-slate-400 mt-1.5">
            {method === PayoutMethod.TELEBIRR
              ? lang === 'am'
                ? 'በቀጥታ ወደ ቴሌብር ስልክዎ ይላካል።'
                : 'Transferred straight to your Telebirr registered phone.'
              : method === PayoutMethod.AIRTIME
              ? lang === 'am'
                ? 'የአየር ሰዓት ወዲያውኑ ወደዚህ ስልክ ይገባል።'
                : 'Airtime top-up is credited immediately to this line.'
              : lang === 'am'
              ? 'በቀጥታ ወደ ሲቢኢ ባንክ ወይም ሲቢኢ ብር ይላካል።'
              : 'Direct transfer to your CBE account or CBE Birr mobile wallet.'}
          </p>
        </div>

        {/* Revolut-style Tactile Amount Input & Denomination Quick-Chips */}
        <div className="flex flex-col gap-2.5">
          <TextInput
            type="number"
            min={MIN_CASHOUT_ETB}
            step="1"
            label={t('wallet.cashoutAmount')}
            value={amount}
            onChange={(e) => {
              setAmount(e.target.value);
              if (errors.amount) setErrors((prev) => ({ ...prev, amount: undefined }));
            }}
            error={errors.amount}
            disabled={loading || !canCashout}
          />

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-zinc-400 font-medium">
              {t('wallet.quickAmounts')}
            </span>
            {[100, 200, 500].map((val) => {
              const chipSelected = Number(amount) === val;
              return (
                <button
                  type="button"
                  key={val}
                  onClick={() => handleQuickAmount(val)}
                  disabled={!canCashout || availableBalance < val}
                  className={`px-3 py-1 text-xs font-mono font-bold rounded-lg border transition ${
                    chipSelected
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/[0.08] bg-[#09090b] hover:bg-white/[0.06] text-zinc-300'
                  } disabled:opacity-35 disabled:cursor-not-allowed`}
                >
                  {val} {t('common.etb')}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleQuickAmount('max')}
              disabled={!canCashout}
              className="px-3 py-1 text-xs font-mono font-bold rounded-lg border border-emerald-500/35 bg-[#09090b] hover:bg-emerald-500/15 text-emerald-300 transition disabled:opacity-35 disabled:cursor-not-allowed"
            >
              {lang === 'am' ? 'ሁሉንም' : 'Max'} ({Math.floor(availableBalance)} {t('common.etb')})
            </button>
          </div>
        </div>

        {errors.form && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/35 text-rose-300 text-xs flex items-center gap-2">
            <IconAlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errors.form}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/[0.07]">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={loading}
            className="border-white/[0.1] bg-transparent hover:bg-white/[0.05] text-slate-300"
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            loading={loading}
            disabled={!canCashout || loading}
            className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black shadow-lg shadow-emerald-500/20"
          >
            {loading ? t('wallet.processingCashout') : t('wallet.submitCashout')}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
